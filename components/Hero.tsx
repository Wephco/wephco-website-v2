'use client'

import { useEffect, useRef, useState } from "react"
import { BiVolumeFull, BiVolumeMute } from "react-icons/bi"
// import heroVideo from '@/public/videos/WephcoV1-compressed.mp4';

const Hero = () => {
  // The video starts muted: browsers block autoplay with sound
  const [soundOn, setSoundOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = !soundOn;
  }, [soundOn]);

  // Save battery and mobile data: play only while the hero is on screen, and
  // don't autoplay for people who have asked their device to reduce motion.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduceMotion.matches) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.1 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative h-96 lg:h-dvh w-full flex items-center justify-center overflow-hidden font-display z-10">
      {/* One video for every screen size. Two copies (one hidden per breakpoint) made
          phones download and play the same 9 MB file twice. */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-contain md:object-cover md:object-center pointer-events-none z-0"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
      >
        <source src="/videos/WephcoV1-compressed.mp4" type="video/mp4" />
      </video>

      <div className="absolute inset-0 bg-linear-to-b from-background-dark/35 via-background-dark/20 to-background-dark/10 z-10" />

      {/* Sound toggle */}
      <button
        type="button"
        onClick={() => setSoundOn((on) => !on)}
        aria-pressed={soundOn}
        aria-label={soundOn ? 'Mute video' : 'Unmute video'}
        title={soundOn ? 'Mute video' : 'Unmute video'}
        className="absolute top-24 left-5 md:top-28 md:left-8 z-20 flex items-center gap-2 rounded-full bg-background-dark/60 backdrop-blur-md border border-primary/40 text-primary px-4 py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-background-dark/80 hover:border-primary transition-all cursor-pointer"
      >
        {soundOn ? (
          <BiVolumeFull className="text-lg" aria-hidden="true" />
        ) : (
          <BiVolumeMute className="text-lg" aria-hidden="true" />
        )}
        {/* <span className="hidden sm:inline">{soundOn ? 'Sound on' : 'Sound off'}</span> */}
      </button>

      {/* <div className='relative z-20 text-center text-white px-6 max-w-4xl pt-16 w-full'>
                <h1 className='text-4xl md:text-7xl font-light mb-6 tracking-tight leading-tight'>
                    Secure Your<br className="md:hidden" />
                    <span className='font-extrabold italic text-primary'>Investment</span>
                </h1>
                <p className='text-slate-300 text-base md:text-xl max-w-2xl mx-auto font-light leading-relaxed mb-4'>
                    With Over $35 Million Sold — Wephco is the most reliable luxury real estate advisory, bridging ambition with generational legacy.
                </p>
                <div className="col-span-1">
                    <button onClick={() => router.push('/properties')} className="bg-primary px-3 py-4 rounded-lg hover:bg-primary/90 cursor-pointer text-black w-50">Search for Property</button>
                </div>
            </div> */}
    </div>
  );
};

export { Hero }
