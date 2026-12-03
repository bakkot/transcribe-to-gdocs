#!/bin/sh
# Builds (if needed) and starts or stops the webtop container. See README.
set -eu
cd "$(dirname "$0")"

usage() {
  cat <<'MSG'
usage: ./run-docker.sh [--with-tunnel]
       ./run-docker.sh --stop

Builds the image if needed and starts the webtop container.
Uses docker, or podman if docker isn't installed. Set CONTAINER_ENGINE=podman
to use podman even if docker is installed.

Without --with-tunnel, it's at https://127.0.0.1:3001, only from this machine.
On a remote machine, forward the port from your own machine first:
  ssh -L 3001:localhost:3001 root@the-remote-machine -N

--with-tunnel also starts a Cloudflare quick tunnel, giving it a public URL
protected by a password. The password is generated into TUNNEL_PASSWORD.txt the
first time and reused after that.

--stop stops and removes the container (and the tunnel, if any). Files in this
directory and in webtop-files are kept.

The desktop runs as your user (as root with podman, which maps that to your
user), so that files it creates in this directory are owned by you. Set PUID
and PGID to override.
MSG
}

tunnel=false
stop=false
for arg in "$@"; do
  case "$arg" in
    --with-tunnel) tunnel=true ;;
    --stop) stop=true ;;
    -h|--help) usage; exit 0 ;;
    *) echo "unknown argument: $arg" >&2; echo >&2; usage >&2; exit 1 ;;
  esac
done

if [ -n "${CONTAINER_ENGINE:-}" ]; then
  engine=$CONTAINER_ENGINE
elif command -v docker >/dev/null 2>&1; then
  engine=docker
elif command -v podman >/dev/null 2>&1; then
  engine=podman
else
  echo 'Neither docker nor podman is installed. Install one of them; see README.' >&2
  exit 1
fi

if ! $engine info >/dev/null 2>&1; then
  if [ "$engine" = podman ] && [ "$(uname)" != Linux ]; then
    echo "podman can't connect to its VM. Start it with \`podman machine start\` (or create it first; see docs/podman.md)." >&2
  else
    echo "$engine isn't working: \`$engine info\` failed. Make sure it's installed, its daemon is running, and you have permission to use it." >&2
  fi
  exit 1
fi

# Pass -a to include ones which aren't running.
containers_exist() {
  [ -n "$($engine ps "$@" -q --filter name=^webtop$ --filter name=^webtop-tunnel$)" ]
}

remove_containers() {
  # The tunnel shares the desktop's network, so it goes first.
  for c in webtop-tunnel webtop; do
    if [ -n "$($engine ps -aq --filter name=^$c$)" ]; then
      $engine stop "$c" >/dev/null
      $engine rm "$c" >/dev/null
    fi
  done
}

if [ "$stop" = true ]; then
  if [ "$tunnel" = true ]; then
    echo '--stop and --with-tunnel cannot be combined. To restart with a tunnel, run with --stop, then with --with-tunnel.' >&2
    exit 1
  fi
  if ! containers_exist -a; then
    echo 'webtop is not running.'
    exit 0
  fi
  remove_containers
  echo 'Stopped.'
  exit 0
fi

tunnel_url() {
  $engine logs webtop-tunnel 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | tail -n 1
}

if containers_exist; then
  if [ -n "$($engine ps -q --filter name=^webtop-tunnel$)" ]; then
    url=$(tunnel_url)
    echo "webtop is already running, with a tunnel at ${url:-(URL not found; check \`$engine logs webtop-tunnel\`)}" >&2
  else
    echo 'webtop is already running, without a tunnel.' >&2
  fi
  echo 'If you want to keep using it, you can. To restart it (e.g. to add or remove the tunnel), first stop it with' >&2
  echo '  ./run-docker.sh --stop' >&2
  echo 'and then run this again.' >&2
  exit 1
fi
# Leftovers which aren't running, e.g. after a reboot.
remove_containers

$engine build -t transcribe-webtop .

if [ "$engine" = podman ]; then
  # Rootless podman maps root in the container to your user outside it.
  puid=${PUID:-0}
  pgid=${PGID:-0}
else
  puid=${PUID:-$(id -u)}
  pgid=${PGID:-$(id -g)}
fi

password=
if [ "$tunnel" = true ]; then
  if [ ! -s TUNNEL_PASSWORD.txt ]; then
    # 16 random characters from a 32-character alphabet without lookalikes, in groups of 4: 80 bits
    LC_ALL=C tr -dc 'a-km-np-z2-9' </dev/urandom | head -c 16 | sed 's/..../&-/g; s/-$//' > TUNNEL_PASSWORD.txt
  fi
  password=$(cat TUNNEL_PASSWORD.txt)
fi

mkdir -p webtop-files
# PASSWORD turns on HTTP basic auth (username abc) in the webtop image; unset means none.
$engine run -d --name webtop --shm-size=1gb \
  -e PUID="$puid" -e PGID="$pgid" \
  ${password:+-e PASSWORD="$password"} \
  -p 127.0.0.1:3001:3001 \
  -v "$PWD/webtop-files":/config \
  -v "$PWD":/transcribe \
  transcribe-webtop >/dev/null

if [ "$tunnel" = true ]; then
  # Shares the desktop's network, so it reaches it at localhost; port 3000 is plain HTTP, and the password applies there too.
  $engine run -d --name webtop-tunnel --network container:webtop \
    docker.io/cloudflare/cloudflared tunnel --no-autoupdate --url http://localhost:3000 >/dev/null

  url=
  i=0
  while [ -z "$url" ] && [ "$i" -lt 30 ]; do
    sleep 1
    url=$(tunnel_url)
    i=$((i + 1))
    if [ -z "$url" ] && [ -z "$($engine ps -q --filter name=^webtop-tunnel$)" ]; then
      echo 'The tunnel exited. Last lines of its log:' >&2
      $engine logs webtop-tunnel 2>&1 | tail -n 3 >&2
      echo 'The desktop is still running without it. Stop it with ./run-docker.sh --stop and try again later.' >&2
      exit 1
    fi
  done
  if [ -z "$url" ]; then
    echo "Tunnel URL not found after 30 seconds. Check \`$engine logs webtop-tunnel\` for errors;" >&2
    echo 'if the URL shows up there later, use that. To try again, run this with --stop and then re-run it.' >&2
    exit 1
  fi
  cat <<MSG

$url
  username: abc
  password: $password

A new URL can take a minute to start working, and your computer may briefly remember the failed lookup if you try too soon.
MSG
else
  echo
  echo 'Open https://127.0.0.1:3001 (on a remote machine, forward the port first; see --help).'
fi

echo
echo "When you're done, stop it with ./run-docker.sh --stop"
