"use client"

import { motion } from "framer-motion"
import { useEffect, useState } from "react"
import { Code, Shield, Cpu, Layers, Brain, Settings, Smartphone } from "lucide-react" // Added Smartphone for PWA
import FallingDotsBackground from "./FallingDotsBackground"

export default function HeroSection() {
  const [animationComplete, setAnimationComplete] = useState(false)

  useEffect(() => {
    setAnimationComplete(true)
  }, [])

  const scrollToAbout = () => {
    const element = document.querySelector("#about")
    if (element) {
      element.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center px-8 overflow-hidden bg-black text-white"
    >
      <FallingDotsBackground />

      {/* Subtle glowing circles */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-5"
          style={{ background: "radial-gradient(circle, #ff6b35 0%, transparent 70%)" }}
          animate={{ scale: [1, 1.3, 1], opacity: [0.05, 0.1, 0.05] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-5"
          style={{ background: "radial-gradient(circle, #f7931e 0%, transparent 70%)" }}
          animate={{ scale: [1.3, 1, 1.3], opacity: [0.1, 0.05, 0.1] }}
          transition={{ duration: 10, repeat: Infinity, delay: 3 }}
        />
      </div>

      <div className="relative z-10 text-center md:text-left max-w-7xl mx-auto grid md:grid-cols-2 items-center gap-12">
        {/* Left Main Content */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1.5, delay: 0.5 }}
        >
          <h1 className="text-6xl md:text-8xl lg:text-9xl font-extrabold leading-none mb-6">
            <span className="text-[#FF6B35]">SOFTWARE</span>
            <br />
            <span className="text-white">DEVELOPER</span>
          </h1>

          <p className="text-lg md:text-xl text-white/70 font-light leading-relaxed mb-8 max-w-lg">
            Hi! I'm <span className="text-white font-medium">Sameer Baiju</span>, a Software Developer building modern, scalable, and secure applications. 
            I specialize in <span className="text-[#FF6B35]">AI/ML integration, PWA development, cybersecurity, and system architecture</span>, 
            delivering high-performance solutions that make an impact.
          </p>

          <motion.a
            href="/SameerBaijuResume.pdf"
            download
            className="group relative overflow-hidden px-10 py-4 bg-[#FF6B35] text-white font-bold tracking-wider uppercase transition-all duration-300 hover:bg-opacity-90 active:scale-95 inline-block cursor-pointer"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            style={{ borderRadius: "2px" }}
          >
            <span className="relative z-10">RESUME</span>
          </motion.a>
        </motion.div>

        {/* Right Skills Section */}
        <motion.div
          className="hidden md:flex flex-col items-end text-right"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1.5, delay: 0.7 }}
        >
          <div className="flex flex-col items-center space-y-8 mt-auto mb-20 text-white/80">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 1, duration: 0.8 }}
              className="flex flex-col space-y-4"
            >
              <div className="flex items-center space-x-2 text-white/60">
                <Code className="w-5 h-5 text-[#FF6B35]" />
                <span className="text-sm font-sans-body">Web & PWA Apps</span>
              </div>
              <div className="flex items-center space-x-2 text-white/60">
                <Smartphone className="w-5 h-5 text-[#FF6B35]" />
                <span className="text-sm font-sans-body">Progressive Web Apps</span>
              </div>
              <div className="flex items-center space-x-2 text-white/60">
                <Shield className="w-5 h-5 text-[#FF6B35]" />
                <span className="text-sm font-sans-body">Cybersecurity</span>
              </div>
              <div className="flex items-center space-x-2 text-white/60">
                <Layers className="w-5 h-5 text-[#FF6B35]" />
                <span className="text-sm font-sans-body">System Design & Architecture</span>
              </div>
              <div className="flex items-center space-x-2 text-white/60">
                <Brain className="w-5 h-5 text-[#FF6B35]" />
                <span className="text-sm font-sans-body">AI & ML Integration</span>
              </div>
              <div className="flex items-center space-x-2 text-white/60">
                <Settings className="w-5 h-5 text-[#FF6B35]" />
                <span className="text-sm font-sans-body">Software Development</span>
              </div>
            </motion.div>

            <motion.p
              className="text-white/60 text-lg font-light leading-relaxed max-w-xs"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.8 }}
            >
              <span className="text-[#FF6B35] text-xl">&lt;span&gt;</span>
              <br />
              Crafting modern software solutions with focus on performance, security, and intelligent design.
              <br />
              <span className="text-[#FF6B35] text-xl">&lt;/span&gt;</span>
            </motion.p>
          </div>
        </motion.div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        className="absolute bottom-16 right-4 md:right-8 flex flex-col items-center space-y-3"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.5, delay: 1.2 }}
      >
        <span className="text-white/60 text-xs font-mono rotate-90 origin-bottom-left tracking-wider">SCROLL</span>
        <motion.div
          className="w-px h-16 bg-white/40"
          animate={{ scaleY: [0, 1, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
      </motion.div>
    </section>
  )
}
