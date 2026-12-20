<script lang="ts">
  import { twMerge, type ClassNameValue } from "tailwind-merge";
  import Hls from "hls.js";

  import type { MuxVideo } from "../types";

  interface Props {
    class?: ClassNameValue;
    imgClass?: ClassNameValue;
    controls?: boolean;
    cover?: boolean;
    autoplay?: boolean;
    muted?: boolean;
    loop?: boolean;
    title?: string;
    posterWidth?: number;
    video: MuxVideo;
  }

  // --- PROPS ---
  let {
    controls = false,
    class: className,
    imgClass,
    cover = false,
    autoplay = true,
    loop = true,
    muted = true,
    title,
    posterWidth = 1920,
    video,
  }: Props = $props();

  // --- STATE ---

  let videoElement: HTMLVideoElement;

  // --- DERIVED STATE ---

  const playbackId = $derived(video?.asset?.playbackId);
  const videoSrc = $derived(
    playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : ""
  );
  // First frame, so the server-rendered poster matches where autoplay starts
  const poster = $derived(
    playbackId
      ? `https://image.mux.com/${playbackId}/thumbnail.webp?width=${posterWidth}&time=0`
      : undefined
  );

  // --- EFFECTS ---

  // Effect to setup the HLS video player.
  // This runs when videoElement is mounted and re-runs if videoSrc changes.

  $effect(() => {
    if (!videoElement || !videoSrc) return;

    let hls: Hls | undefined;

    const startPlayback = () => {
      if (!autoplay) return;
      videoElement.muted = true;
      videoElement.play().catch(() => {});
    };

    // Try hls.js before the browser's own player. Newer Chrome answers "maybe" to
    // canPlayType for HLS, then fails on these streams and leaves the poster showing.
    // iPhones have no MediaSource, so they keep using their native player.
    if ("MediaSource" in window && Hls.isSupported()) {
      hls = new Hls();
      hls.loadSource(videoSrc);
      hls.attachMedia(videoElement);
      hls.on(Hls.Events.MANIFEST_PARSED, startPlayback);
    } else if (videoElement.canPlayType("application/vnd.apple.mpegurl")) {
      videoElement.src = videoSrc;
      startPlayback();
    } else {
      console.error("This browser does not support HLS.");
    }

    // The cleanup function runs before the effect re-runs or when the component unmounts.
    // This is crucial for destroying the Hls.js instance to prevent memory leaks.
    return () => {
      hls?.destroy();
    };
  });
</script>

<figure class={twMerge("relative h-full w-full select-none", className)}>
  <video
    bind:this={videoElement}
    class={twMerge([
      "relative h-auto w-full transition-opacity duration-700 select-none",
      cover ? "h-full object-cover" : "",
      imgClass,
    ])}
    draggable="false"
    {controls}
    {muted}
    {autoplay}
    {loop}
    playsinline={autoplay}
    {poster}
    aria-label={title}
  ></video>
</figure>
