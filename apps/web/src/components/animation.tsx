"use client";

import { motion, useReducedMotion } from "motion/react";
import type { HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";
import { motionConfig } from "../lib/motion-config";

export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={className}
      initial={reduce ? false : { opacity: 0, y: 8 }}
      transition={{ duration: reduce ? 0 : motionConfig.duration.enter, ease: motionConfig.easing }}
    >
      {children}
    </motion.div>
  );
}

export function ScrollReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={motionConfig.viewport}
      transition={{ duration: reduce ? 0 : motionConfig.duration.reveal, delay: reduce ? 0 : delay, ease: motionConfig.easing }}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCard({ children, className, ...props }: HTMLMotionProps<"div">) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      whileHover={reduce ? undefined : { y: -5, scale: 1.01 }}
      whileTap={reduce ? undefined : { scale: 0.995 }}
      transition={{ duration: reduce ? 0 : motionConfig.duration.fast, ease: motionConfig.easing }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function LoadingAnimation({ label = "Loading" }: { label?: string }) {
  return <span aria-label={label} className="loading-orbit" role="status"><span /><span /><span /></span>;
}

export function AnimatedGradient({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animated-gradient ${className}`} />;
}
