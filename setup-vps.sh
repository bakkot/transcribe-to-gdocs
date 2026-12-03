#!/bin/sh
# Sets up a fresh Debian/Ubuntu VPS: installs docker, clones this repo, and builds the webtop image.
# Doesn't start the container. Re-running it pulls the latest code and rebuilds if needed;
# then restart the container: `run-docker.sh --stop` and run-docker.sh again.
# Run as root on the VPS, e.g.:
#   ssh root@the-remote-machine 'curl -fsSL https://raw.githubusercontent.com/bakkot/transcribe-to-gdocs/soniox/setup-vps.sh | sh'
set -eu

if [ "$(id -u)" -ne 0 ]; then
  echo 'must be run as root' >&2
  exit 1
fi

dir=/root/live-transcribe-soniox

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

if ! command -v git >/dev/null; then
  if ! command -v apt-get >/dev/null; then
    echo 'git is not installed and apt-get is not available; install git and re-run' >&2
    exit 1
  fi
  apt-get update && apt-get install -y git
fi

if [ -d "$dir" ]; then
  git -C "$dir" pull
else
  git clone -b soniox https://github.com/bakkot/transcribe-to-gdocs.git "$dir"
fi

cd "$dir"

# `docker pull` retries failed downloads; the build doesn't.
# Only pull if missing so that re-running this doesn't pick up a newer base image.
base=$(sed -n 's/^FROM //p' Dockerfile)
if ! docker image inspect "$base" >/dev/null 2>&1; then
  docker pull "$base"
fi
docker build -t transcribe-webtop .

cat <<MSG

Done. From your own machine, copy your secrets over:
  scp SONIOX_KEY.txt SONIOX_BALANCE_KEY.txt gdocs-client-oauth-secret.json GENERATED_TOKEN.json root@<this-machine>:$dir/
Then on this machine, start it with
  $dir/run-docker.sh
or, for a public password-protected URL,
  $dir/run-docker.sh --with-tunnel
See its --help for details.
MSG
