#!/bin/sh
# Starts the webtop with a public, password-protected URL via a Cloudflare quick tunnel.
# Generates a password into .env if there isn't one already.
set -eu
cd "$(dirname "$0")"

touch .env
if ! grep -q '^PASSWORD=' .env; then
  # 16 random characters from a 32-character alphabet without lookalikes, in groups of 4: 80 bits
  echo "PASSWORD=$(LC_ALL=C tr -dc 'a-km-np-z2-9' </dev/urandom | head -c 16 | sed 's/..../&-/g; s/-$//')" >> .env
fi

docker compose -f compose.yaml -f compose.tunnel.yaml up -d "$@"

url=
i=0
while [ -z "$url" ] && [ "$i" -lt 30 ]; do
  sleep 1
  url=$(docker compose -f compose.yaml -f compose.tunnel.yaml logs tunnel 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | tail -n 1)
  i=$((i + 1))
done
if [ -z "$url" ]; then
  echo 'tunnel URL not found; check `docker compose -f compose.yaml -f compose.tunnel.yaml logs tunnel`' >&2
  exit 1
fi

cat <<MSG

$url
  username: abc
  password: $(sed -n 's/^PASSWORD=//p' .env)

A new URL can take a minute to start working, and your computer may briefly remember the failed lookup if you try too soon.
MSG
