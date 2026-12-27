"use client"

import { motion } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Github, Linkedin, Mail, Globe, Phone, MapPin, ArrowUpRight, Send } from "lucide-react"

export default function ContactSection() {
  return (
    <section id="contact" className="py-32 px-8 relative overflow-hidden">
      {/* Ambient background elements */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div 
          className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3] 
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div 
          className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"
          animate={{ 
            scale: [1.2, 1, 1.2],
            opacity: [0.3, 0.5, 0.3] 
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        />
        <motion.div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-red-500/5 rounded-full blur-3xl"
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [0.2, 0.4, 0.2] 
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          className="text-center mb-20"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          viewport={{ once: true }}
        >
          <motion.div
            className="inline-block mb-6"
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            <Send className="w-12 h-12 text-white/50" />
          </motion.div>

          <h2 className="text-6xl md:text-7xl font-light text-white mb-8 tracking-tight leading-none font-serif-display">
            Let's Connect
          </h2>
          
          <div className="flex items-center justify-center space-x-4 mb-8">
            <div className="w-16 h-px bg-gradient-to-r from-transparent via-white/40 to-white/20"></div>
            <div className="w-2 h-2 bg-white/40 rotate-45"></div>
            <div className="w-16 h-px bg-gradient-to-l from-transparent via-white/40 to-white/20"></div>
          </div>

          <p className="text-lg text-white/70 max-w-2xl mx-auto font-light leading-relaxed font-sans-body">
            Open to work opportunities, collaborations, and discussions related to software development, AI integration,
            and cybersecurity.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            viewport={{ once: true }}
          >
            <Card className="bg-white/[0.02] backdrop-blur-sm border-white/10 hover:bg-white/[0.04] hover:border-white/20 transition-all duration-500 h-full group">
              <CardContent className="p-8">
                <h3 className="text-2xl font-light text-white mb-8 font-sans-modern flex items-center">
                  <span className="w-8 h-px bg-white/40 mr-4"></span>
                  Get In Touch
                </h3>

                <div className="space-y-6">
                  {[
                    { icon: Mail, label: "Email", value: "sameerbaiju792@gmail.com", link: "mailto:sameerbaiju792@gmail.com" },
                    { icon: Phone, label: "Phone", value: "+977 9843019129", link: "tel:+9779843019129" },
                    { icon: MapPin, label: "Location", value: "Kathmandu, Nepal", link: null },
                    { icon: Globe, label: "Website", value: "sameerbaiju.com.np", link: "https://sameerbaiju.com.np" },
                  ].map((item, index) => (
                    <motion.div
                      key={index}
                      className="flex items-center space-x-4 group/item"
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.3 + index * 0.1 }}
                      viewport={{ once: true }}
                    >
                      <motion.div 
                        className="w-12 h-12 bg-white/[0.05] group-hover/item:bg-white/[0.1] rounded-lg flex items-center justify-center transition-all duration-300 border border-white/0 group-hover/item:border-white/20"
                        whileHover={{ scale: 1.1, rotate: 5 }}
                      >
                        <item.icon className="w-5 h-5 text-white/70 group-hover/item:text-white transition-colors" />
                      </motion.div>
                      <div className="flex-1">
                        <p className="text-white/50 text-sm font-sans-body">{item.label}</p>
                        {item.link ? (
                          <a 
                            href={item.link}
                            className="text-white/90 font-sans-body hover:text-white transition-colors inline-flex items-center gap-1 group/link"
                          >
                            {item.value}
                            <ArrowUpRight className="w-3 h-3 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                          </a>
                        ) : (
                          <p className="text-white/90 font-sans-body">{item.value}</p>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Social Links & Info */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            {/* Social Links Card */}
            <Card className="bg-white/[0.03] backdrop-blur-sm border-white/10 hover:bg-white/[0.05] hover:border-white/20 transition-all duration-500">
              <CardContent className="p-8">
                <h3 className="text-2xl font-light text-white mb-6 font-sans-modern flex items-center">
                  <span className="w-8 h-px bg-white/40 mr-4"></span>
                  Find Me Online
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Linkedin, label: "LinkedIn", href: "https://np.linkedin.com/in/sameer-baiju-7a3054240", color: "hover:border-blue-400/50 hover:bg-blue-400/5" },
                    { icon: Github, label: "GitHub", href: "https://github.com/sameer266", color: "hover:border-purple-400/50 hover:bg-purple-400/5" },
                    { icon: Mail, label: "Email", href: "mailto:sameerbaiju792@gmail.com", color: "hover:border-green-400/50 hover:bg-green-400/5" },
                    { icon: Globe, label: "Website", href: "https://sameerbaiju.com.np", color: "hover:border-orange-400/50 hover:bg-orange-400/5" },
                  ].map((social, index) => (
                    <motion.div
                      key={index}
                      whileHover={{ scale: 1.05, y: -4 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Button
                        variant="outline"
                        className={`w-full h-full py-6 border-white/20 text-white hover:text-white font-sans-body bg-transparent transition-all duration-300 ${social.color}`}
                        asChild
                      >
                        <a href={social.href} target="_blank" rel="noopener noreferrer">
                          <div className="flex flex-col items-center gap-2">
                            <social.icon className="w-5 h-5" />
                            <span className="text-sm font-medium">{social.label}</span>
                          </div>
                        </a>
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

      
          </motion.div>
        </div>

        {/* Footer */}
        <motion.div
          className="mt-20 pt-8 border-t border-white/10"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.6 }}
          viewport={{ once: true }}
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-white/40 font-light font-sans-body text-sm">
              © {new Date().getFullYear()} Sameer Baiju. Building the future with secure, scalable solutions.
            </p>
            
            <div className="flex items-center space-x-2">
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1.5 h-1.5 bg-white/30 rounded-full"
                  animate={{ 
                    scale: [1, 1.5, 1],
                    opacity: [0.3, 0.8, 0.3] 
                  }}
                  transition={{ 
                    duration: 2, 
                    repeat: Infinity, 
                    delay: i * 0.3 
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}