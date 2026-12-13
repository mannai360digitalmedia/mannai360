import { createContext, useContext, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
const MotionContext = createContext({ paused: false, setPaused: () => {} });
export const usePublicMotion = () => useContext(MotionContext);
export function PublicMotionProvider({ children }) {
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 28 });
  return (
    <MotionContext.Provider value={{ paused, setPaused }}>
      <div className={paused ? "public-motion-paused" : ""}>
        {!reduce && !paused && (
          <motion.div
            className="public-scroll-progress"
            style={{ scaleX: progress }}
            aria-hidden="true"
          />
        )}
        {children}
      </div>
    </MotionContext.Provider>
  );
}
// Transform-only motion keeps layout stable; pointer tilt is disabled for touch.
export function DepthCard({ children }) {
  const target = useRef();
  const { paused } = usePublicMotion();
  const reduced = useReducedMotion();
  const still = paused || reduced;
  const { scrollYProgress } = useScroll({
    target,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [65, 0, -55]);
  const rotateX = useSpring(0, { stiffness: 170, damping: 24 });
  const rotateY = useSpring(0, { stiffness: 170, damping: 24 });
  function reset() {
    rotateX.set(0);
    rotateY.set(0);
  }
  return (
    <motion.div
      ref={target}
      className="public-depth-card"
      style={{
        y: still ? 0 : y,
        rotateX: still ? 0 : rotateX,
        rotateY: still ? 0 : rotateY,
        transformPerspective: 1100,
      }}
      onPointerMove={(e) => {
        if (still || e.pointerType !== "mouse") return;
        const rect = e.currentTarget.getBoundingClientRect();
        rotateY.set(((e.clientX - rect.left) / rect.width - 0.5) * 18);
        rotateX.set(-((e.clientY - rect.top) / rect.height - 0.5) * 14);
      }}
      onPointerLeave={reset}
      onBlur={reset}
    >
      {children}
    </motion.div>
  );
}
export function ScrollReveal({ children, className = "" }) {
  const { paused } = usePublicMotion();
  const reduced = useReducedMotion();
  const still = paused || reduced;
  return (
    <motion.section
      className={className}
      initial={still ? false : { opacity: 0, y: 85, rotateX: 10, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      animate={still ? { opacity: 1, y: 0, rotateX: 0, scale: 1 } : undefined}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.section>
  );
}
