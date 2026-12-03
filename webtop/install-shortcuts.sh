#!/bin/sh
# Runs at desktop login (via /etc/xdg/autostart) to put the launchers in shortcuts/ on the desktop.
# XFCE asks before running a launcher on the desktop unless it's executable and its checksum is recorded
# in the file's metadata, which needs the desktop session, hence doing this at login rather than at build.
set -eu

# Larger than the default so that desktop icon labels like "Terminal" aren't cut off.
xfconf-query -c xfce4-desktop -p /desktop-icons/icon-size -n -t uint -s 64

desktop=$(xdg-user-dir DESKTOP)
mkdir -p "$desktop"
for src in /opt/transcribe-webtop/shortcuts/*.desktop; do
  dst="$desktop/$(basename "$src")"
  if ! cmp -s "$src" "$dst"; then
    cp "$src" "$dst"
  fi
  chmod +x "$dst"
  gio set "$dst" metadata::xfce-exe-checksum "$(sha256sum "$dst" | cut -d ' ' -f 1)"
done
