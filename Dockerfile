FROM lscr.io/linuxserver/webtop:debian-xfce
RUN apt-get update && apt-get install -y nodejs sox libsox-fmt-pulse tmux \
  && rm -rf /var/lib/apt/lists/*
# The repo gets mounted at /transcribe, which would hide a node_modules installed there.
# Node looks for node_modules in every parent directory, so /node_modules works.
# (Installed elsewhere and symlinked so that package.json's "type": "module" doesn't apply to all of /.)
COPY package.json package-lock.json /opt/transcribe-deps/
RUN cd /opt/transcribe-deps && npm ci && ln -s /opt/transcribe-deps/node_modules /node_modules
# Desktop shortcuts; see webtop/install-shortcuts.sh
COPY webtop/ /opt/transcribe-webtop/
RUN ln -s /opt/transcribe-webtop/install-shortcuts.desktop /etc/xdg/autostart/transcribe-install-shortcuts.desktop
