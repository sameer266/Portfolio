"use client"

import { motion } from "framer-motion"
import { useEffect, useState } from "react"

export default function SplashScreen() {
  const [showSplash, setShowSplash] = useState(true)
  const [fadeOut, setFadeOut] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setFadeOut(true)
      setTimeout(() => setShowSplash(false), 1200)
    }, 3000)
    return () => clearTimeout(timer)
  }, [])

  if (!showSplash) return null

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black overflow-hidden"
      animate={{ opacity: fadeOut ? 0 : 1 }}
      transition={{ duration: 1.2, ease: [0.43, 0.13, 0.23, 0.96] }}
    >
      {/* Animated grain texture overlay */}
      <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay pointer-events-none">
        <motion.div
          className="w-full h-full"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' /%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' /%3E%3C/svg%3E")`,
          }}
          animate={{ x: [0, -20, 0], y: [0, -20, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        />
      </div>

      {/* Multiple layered light beams */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: fadeOut ? 0 : [0, 0.4, 0.6, 0.3, 0] }}
        transition={{ duration: 3.5, times: [0, 0.2, 0.5, 0.8, 1], ease: "easeInOut" }}
      >
        {/* Primary crimson glow */}
        <motion.div
          className="absolute top-1/2 left-1/2 w-[180vmax] h-[180vmax] rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(139, 0, 0, 0.4) 0%, transparent 70%)",
            transform: "translate(-50%, -50%)",
            filter: "blur(120px)",
          }}
          animate={{
            scale: [0.8, 1.2, 1, 1.1, 0.9],
            opacity: [0, 0.6, 0.8, 0.5, 0],
          }}
          transition={{ duration: 3.5, ease: [0.43, 0.13, 0.23, 0.96] }}
        />

        {/* Secondary blue accent */}
        <motion.div
          className="absolute top-1/3 right-1/4 w-[100vmax] h-[100vmax] rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(59, 130, 246, 0.2) 0%, transparent 70%)",
            filter: "blur(100px)",
          }}
          animate={{
            scale: [0.5, 1.3, 1],
            opacity: [0, 0.3, 0],
            x: [100, -50, 0],
            y: [100, -50, 0],
          }}
          transition={{ duration: 3.2, delay: 0.3, ease: "easeOut" }}
        />

        {/* Tertiary purple accent */}
        <motion.div
          className="absolute bottom-1/3 left-1/4 w-[80vmax] h-[80vmax] rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(168, 85, 247, 0.15) 0%, transparent 70%)",
            filter: "blur(90px)",
          }}
          animate={{
            scale: [0.6, 1.2, 1],
            opacity: [0, 0.25, 0],
            x: [-80, 40, 0],
            y: [-80, 40, 0],
          }}
          transition={{ duration: 3, delay: 0.5, ease: "easeOut" }}
        />
      </motion.div>

      {/* Vignette effect */}
      <div className="absolute inset-0 bg-gradient-radial from-transparent via-transparent to-black opacity-60" />

      {/* Content container */}
      <div className="relative text-center z-10">
        {/* Letter reveal effect for SB */}
        <div className="overflow-hidden">
          <motion.h1
            className="text-[12rem] md:text-[16rem] lg:text-[20rem] font-black text-white tracking-[0.05em] leading-none font-serif-display"
            initial={{ y: "100%", opacity: 0 }}
            animate={{ 
              y: fadeOut ? "-100%" : "0%", 
              opacity: fadeOut ? 0 : 1 
            }}
            transition={{ 
              duration: 1.2, 
              delay: 0.3,
              ease: [0.43, 0.13, 0.23, 0.96] 
            }}
          >
            <motion.span
              className="inline-block relative"
              animate={!fadeOut ? {
                textShadow: [
                  "0 0 20px rgba(255, 255, 255, 0.1)",
                  "0 0 40px rgba(255, 255, 255, 0.3), 0 0 60px rgba(139, 0, 0, 0.2)",
                  "0 0 20px rgba(255, 255, 255, 0.1)",
                ],
              } : {}}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <motion.span
                className="inline-block"
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: fadeOut ? 0 : 1, x: fadeOut ? -50 : 0 }}
                transition={{ duration: 0.8, delay: 0.5, ease: [0.43, 0.13, 0.23, 0.96] }}
              >
                S
              </motion.span>
              <motion.span
                className="inline-block"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: fadeOut ? 0 : 1, x: fadeOut ? 50 : 0 }}
                transition={{ duration: 0.8, delay: 0.7, ease: [0.43, 0.13, 0.23, 0.96] }}
              >
                B
              </motion.span>
            </motion.span>
          </motion.h1>
        </div>

        {/* Animated line separator */}
        <motion.div
          className="flex items-center justify-center space-x-4 my-8"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ 
            opacity: fadeOut ? 0 : 1, 
            scale: fadeOut ? 0 : 1 
          }}
          transition={{ duration: 0.8, delay: 1.3, ease: "easeOut" }}
        >
          <motion.div 
            className="h-px bg-gradient-to-r from-transparent via-white/60 to-transparent"
            initial={{ width: 0 }}
            animate={{ width: fadeOut ? 0 : 120 }}
            transition={{ duration: 1, delay: 1.5, ease: "easeOut" }}
          />
          <motion.div 
            className="w-1.5 h-1.5 bg-white/60 rotate-45"
            animate={!fadeOut ? {
              scale: [1, 1.5, 1],
              opacity: [0.6, 1, 0.6],
            } : {}}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div 
            className="h-px bg-gradient-to-l from-transparent via-white/60 to-transparent"
            initial={{ width: 0 }}
            animate={{ width: fadeOut ? 0 : 120 }}
            transition={{ duration: 1, delay: 1.5, ease: "easeOut" }}
          />
        </motion.div>

        {/* Professional title with stagger effect */}
        <motion.div
          className="overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: fadeOut ? 0 : 1 }}
          transition={{ duration: 0.6, delay: 1.8 }}
        >
          <motion.p
            className="text-xl md:text-2xl text-white/90 font-light tracking-[0.2em] font-sans-modern"
            initial={{ y: 30, opacity: 0 }}
            animate={{ 
              y: fadeOut ? -30 : 0, 
              opacity: fadeOut ? 0 : 1 
            }}
            transition={{ duration: 0.8, delay: 1.8, ease: [0.43, 0.13, 0.23, 0.96] }}
          >
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: fadeOut ? 0 : 1, y: 0 }}
              transition={{ duration: 0.5, delay: 2.0 }}
            >
              SOFTWARE & AI
            </motion.span>
            <span className="mx-3 text-white/40">|</span>
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: fadeOut ? 0 : 1, y: 0 }}
              transition={{ duration: 0.5, delay: 2.2 }}
            >
              CYBERSECURITY
            </motion.span>
          </motion.p>
        </motion.div>

        {/* Subtle bottom accent */}
        <motion.div
          className="absolute -bottom-32 left-1/2 transform -translate-x-1/2"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ 
            opacity: fadeOut ? 0 : [0, 0.3, 0.3, 0], 
            scale: fadeOut ? 0 : [0, 1, 1, 0.8] 
          }}
          transition={{ duration: 2.5, delay: 2, times: [0, 0.3, 0.7, 1] }}
        >
          <div className="w-64 h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent rounded-full" />
        </motion.div>
      </div>

      {/* Particles floating effect */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-white/30 rounded-full"
          style={{
            left: `${20 + i * 10}%`,
            top: `${30 + (i % 3) * 20}%`,
          }}
          animate={!fadeOut ? {
            y: [-20, -60, -20],
            opacity: [0, 0.6, 0],
            scale: [0, 1, 0],
          } : {}}
          transition={{
            duration: 3 + i * 0.2,
            repeat: Infinity,
            delay: 1.5 + i * 0.3,
            ease: "easeInOut",
          }}
        />
      ))}
    </motion.div>
  )
}