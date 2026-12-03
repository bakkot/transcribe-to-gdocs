# Live transcribe to google docs

Transcribe your audio out or audio in to Google Docs in real time using [Soniox](https://soniox.com/). (See branches for other services.)

As of this writing Soniox is on the pareto frontier for accuracy x cost for realtime transcriptions, and also provides diarization, which is very helpful.

If you don't need the ability to edit transcripts in realtime, you may prefer to use one of the many other, more polished transcription services.

## Setup

Do either the "local" or "Docker/podman" section, then the remaining sections.

### Local

Have node installed. Have `sox` or `sox_ng` installed, and have the provided `rec` binary on your path.

`npm install` to install project dependencies. This intentionally pins a rather outdated version of the `googleapis` package because I couldn't figure out how to do authentication with the newer one, sorry.

If you want to record meetings or other audio playing from your computer, you will also need to figure out how to route your audio out to your audio in, because this only transcribes your audio in (with [`node-record-lpcm16`](https://www.npmjs.com/package/node-record-lpcm16) wrapping `rec`). On MacOS I use the excellent [BlackHole Audio](https://github.com/ExistentialAudio/BlackHole) tool. Claude claims that on Linux every PulseAudio/PipeWire output device ("sink") has a corresponding `.monitor` input device ("source") which carries whatever is being played, so all you need is for the default input to be the monitor of the default output.

If you want to also listen to the meeting on the same computer, you'll need [a multi-output device](https://github.com/ExistentialAudio/BlackHole/wiki/Multi-Output-Device), which on MacOS you can do with built-in tools.

I don't have a good solution for also transcribing your actual microphone so you can participate and be transcribed as well. Technically this is easy to do with [an aggregate input device](https://github.com/ExistentialAudio/BlackHole/wiki/Aggregate-Device), but this will add your audio stream to the transcript even when you aren't actively participating (i.e., it's not conditioned on you being unmuted in the meeting, because it has no awareness of the meeting). If you have a hardware switch for your mic this could be OK. I just use a second computer.

### Docker/podman

(This section can also be done on a rented VPS; see [below](#with-a-cloud-provider).)

The [linuxserver webtop](https://docs.linuxserver.io/images/docker-webtop/) Docker image runs an XFCE desktop that you access from your own browser, including audio, and already has Chromium and audio routing set up the way we need it. I'm going to assume you're familiar with Docker and have it or podman installed; if you need more hand-holding, see [docs/podman.md](docs/podman.md). If you're doing this on a VPS, `./setup-vps.sh` will set it and also this directory up for you.

Steps:

1. From this directory, build and start the container:
   ```sh
   ./run-docker.sh --with-tunnel
   ```
1. Open the URL it prints, and log in with the username and password it prints.
1. In the remote desktop, open the terminal from the shortcut on the desktop, or `docker exec -it -u abc -w /transcribe webtop bash` on the machine running the container instead if you don't want to use the webtop UI for the terminal.
1. To check that audio routing works, play something (e.g. a YouTube video or [something off archive.org](https://archive.org/details/gov.fdr.309)) in Chromium on the remote desktop and run `rec -S -n` in that terminal. This shows a level meter which should move while the audio plays and go empty when you pause it.
1. Continue from [Running](#running).
1. When you're done, `./run-docker.sh --stop`.

The `--with-tunnel` option will cause it to set up a [Cloudflare quick tunnel](https://try.cloudflare.com), which gives it a random public `https://....trycloudflare.com` URL, and protects it with a random password. You can omit that option if you don't want that, in which case it's at `https://127.0.0.1:3001` with no password, and you'll need to click through a self-signed certificate warning; it has to be HTTPS for the audio to work. Note that the URL changes (but not the password) whenever the tunnel container restarts.

The desktop has shortcuts for a terminal and a file manager in `/transcribe`, and for Chromium for you to join the meeting.

This directory is mounted at `/transcribe` inside the container, so your secrets from the Google and Soniox sections below are available there (once you do those steps), and edits to e.g. `replacements.js` take effect immediately. After a `git pull`, stop it with `./run-docker.sh --stop` and run `./run-docker.sh` again; it only rebuilds if the `Dockerfile` or npm dependencies changed. `webtop-files` is mounted as the desktop's home directory.

The desktop runs as your user, so that it can write to this directory and files it creates there are owned by you. (With podman it runs as root inside the container, which rootless podman maps to your user.) Set `PUID` and `PGID` to override.

#### With a cloud provider

You can use a cloud provider such as DigitalOcean. I tested on DigitalOcean using a droplet with the 4 shared vCPUs + 8 GB RAM config, at $0.071/hour at time of writing.

`setup-vps.sh` sets up a fresh Debian/Ubuntu machine: it installs docker, clones this repo to `/root/live-transcribe-soniox`, and builds the image. Run it as root on the remote machine:

```sh
curl -fsSL https://raw.githubusercontent.com/bakkot/transcribe-to-gdocs/soniox/setup-vps.sh | sh
```

Running it again later pulls the latest code and rebuilds if needed. It doesn't start or restart the container; do that yourself as below. After the first run, copy your secrets over:

```sh
scp SONIOX_KEY.txt SONIOX_BALANCE_KEY.txt gdocs-client-oauth-secret.json GENERATED_TOKEN.json root@the-remote-machine:live-transcribe-soniox/
```

`GENERATED_TOKEN.json` is the token used for Google Docs auth and can be generated by running `node src/run.ts placeholder` on your local computer and then following the flow to sign in on your browser. If it's missing or expired, the Google sign-in flow will open in Chromium on the remote desktop, which works fine but requires you to sign in within the container.

Then either start it with `/root/live-transcribe-soniox/run-docker.sh --with-tunnel`, or omit the `--with-tunnel` option and use SSH to forward the port:

```sh
ssh -L 3001:localhost:3001 root@the-remote-machine -N
```

Without `--with-tunnel` the desktop has no password, so don't change `run-docker.sh` to expose its port publicly.

### Google

(Note: Google changes their pages distressingly often. This may no longer be the process. The goal is to create a project and an OAuth client such that you have a `.json` with `"installed": { "client_id": ..., "client_secret": ..., ... }` and your project has the Docs API enabled and asks for the `.../auth/documents` scope.)

1. go here: https://console.cloud.google.com/apis/library
1. make sure you're in the google account you want to use
1. create a new google cloud project (or select it if already created)
1. search for the Google Docs API, click on it, then click Enable
1. on the left pane, click 'OAuth Consent Screen'
1. click 'Clients'
1. click 'Get Started'
1. enter a name for the app and select a support email, then click 'Next'
1. select 'External' audience, then click 'Next'
1. enter a contact email, then click 'Next', 'Continue', then 'Create'
1. on the left pane, click 'Data Access'
1. click 'Add or remove scopes'
1. change 'Rows per page' to 100
1. find '.../auth/documents', click the checkbox for it, and click 'Update' at the bottom
1. click 'Save' at the bottom
1. on the left pane, 'Audience'
1. scroll down to 'Test users' and click 'Add users' (probably only necessary if not your account)
1. add the google account you want to use for the app and click 'Save'
1. click the hamburger menu icon in the top left and click 'APIs & Services'
1. click 'Credentials'
1. click Create Credentials at the top, select "OAuth Client ID"
1. set the type to "Desktop app", give it a name, and click "create"
1. click 'Download JSON'
1. save it to a file named `gdocs-client-oauth-secret.json`

### Soniox

Sign up on [their website](https://soniox.com/), enable billing, give it some money (it costs ~$0.12/hr so $10 will cover > 80 hours of transcribing), get an API key, and put it in `SONIOX_KEY.txt`. Unlike Google, this is a normal company which wants you to give them money, so they don't make it complicated.

To get a warning on startup when your balance is low, also create an [organization API key](https://docs.soniox.com/console/organization-api#overview) with the "Balance and spend" permission and put it in `SONIOX_BALANCE_KEY.txt`. This is optional.

## Running

`./run.sh doc_id [--tab "tab name"]`

The `doc_id` is the `1fOSJp9hZLoR2BhiE0da87bLtoBBgcvGdi063IU1wqW8` part of doc's URL, as in `https://docs.google.com/document/d/1fOSJp9hZLoR2BhiE0da87bLtoBBgcvGdi063IU1wqW8/edit`. Make sure it's a document you have permission to edit.

The tab name is optional; if omitted it will write to the first tab.

The first time you run it, or if you haven't used it in a while, it should pop up a browser window to ask you to grant access. It will have a big "Google hasn’t verified this app" warning you can click through by clicking "advanced" then "go to (your app)". The subsequent permissions screen should ask for permissions to "See, edit, create, and delete all your Google Docs documents" and no other permissions if you followed the instructions above. Grant it and you should be up and running.

Text will be printed to the console as it runs, and should be appearing in the specified tab of the specified document. If the transcription makes a particular error repeatedly, you can add replacement rules in `replacements.js`. This file is automatically reloaded every couple seconds.

You will of course also need to join the meeting (or whatever) from the computer where this is running. You can turn off video in the meeting (and probably should, especially if you're using docker).

## Backup transcripts

In case the Google Doc is on the fritz or the transcript otherwise gets lost, a local copy is saved to `backup YYYY-MM-DD HH-MM-SS.txt`.
