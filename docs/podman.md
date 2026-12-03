# Podman

## Setup

Install podman. On Linux that's all you need. On MacOS or Windows, podman runs containers in a Linux VM. The first time you'll need to create it:

```sh
podman machine init --cpus 4 --memory 8192
```

Then start it (again, Mac/Windows only); you'll also need to do this if it's been stopped (e.g. with `podman machine stop` or by restarting your computer):

```sh
podman machine start
```

Upgrading podman can delete the existing VM; if `podman machine start` says it doesn't exist, run the `init` command again.

On Mac/Windows this directory needs to be somewhere [the VM can read](https://man.archlinux.org/man/containers.conf.5.en#MACHINE_TABLE:~:text=Host%20directories%20to%20be%20mounted%20as%20volumes%20into%20the%20VM%20by%20default.), e.g. anywhere under your home directory.

From this directory, build and start the container:

```sh
./run-docker.sh
```

This uses podman if docker isn't installed. (If you have both, run `CONTAINER_ENGINE=podman ./run-docker.sh`.)

The first time, this will download a ~4 GB base image. Later runs reuse it, and only rebuild the small layer on top if the `Dockerfile` or npm dependencies changed.

Then open `https://127.0.0.1:3001` and click through the self-signed certificate warning.

At least on MacOS it's possible for something to be listening on `*:3001` and still have the command succeed, because it's binding `127.0.0.1:3001` exactly, so you may need to ensure you open exactly the above URL. I couldn't figure out a good way to prevent this (lack of) conflict. To use a different port, change the first `3001` in `run-docker.sh`, e.g. `127.0.0.1:3002:3001`.

Continue from the [Docker/podman](../README.md#dockerpodman) section of the README.

### PUID

With podman, `run-docker.sh` sets `PUID=0 PGID=0`, which runs the desktop as root inside the container. With rootless podman, root in the container is your own user outside it, so files the desktop creates in this directory and `webtop-files` are owned by you. Without it they're owned by an arbitrary high-numbered user ID and you can't write to them from outside (and the desktop can't write to this directory).

## Getting files in and out

This directory is mounted at `/transcribe` and `webtop-files` is the desktop's home directory, so you can just copy files into either.

For files elsewhere in the container, use `podman cp`, which works in both directions:

```sh
podman cp webtop:/tmp/test.wav .
```

## Getting a shell

You can use the terminal in the remote desktop, or get one with:

```sh
podman exec -it -w /transcribe -u abc webtop bash
```

`abc` is the desktop's user (with the `PUID=0` above it's root inside the container, so `sudo` isn't needed, though it works). A shell from `podman exec` has the same audio setup as the desktop, so `rec` works in it.

## Cleaning up

To stop the desktop:

```sh
./run-docker.sh --stop
```

This deletes the container, but keeps the images (the ~4 GB base plus the small layer from the `Dockerfile`, and `cloudflared` if you used the tunnel). If you want those gone too:

```sh
podman rmi -i transcribe-webtop lscr.io/linuxserver/webtop:debian-xfce docker.io/cloudflare/cloudflared
```

On MacOS/Windows, podman's VM keeps running (and using memory) after that; stop it with `podman machine stop`.

The `webtop-files` directory is kept; delete it yourself if you're done with it. Anything you `apt-get install`ed by hand lives in the container and is lost when it's stopped; add it to the `Dockerfile` if you want it to stick.
