"use client"

import { motion } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useState } from "react"
import { Shield, ExternalLink } from "lucide-react"

interface SkillCardProps {
  skill: {
    name: string
    level: number
    category: string
    projects: number
    color: string
    description: string
  }
  index: number
}

function SkillCard({ skill, index }: SkillCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: index * 0.1 }}
      viewport={{ once: true }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
    >
      <Card className="bg-white/[0.02] backdrop-blur-sm border-white/10 hover:bg-white/[0.05] hover:border-red-500/20 transition-all duration-500 h-full">
        <CardContent className="p-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-light text-white font-mono">{skill.name}</h3>
            <Badge className={`${skill.color} bg-opacity-20 border-opacity-30`}>{skill.category}</Badge>
          </div>

          <p className="text-white/60 font-light text-sm mb-6 font-mono leading-relaxed">{skill.description}</p>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-white/50 text-sm font-mono">Proficiency</span>
              <span className={`text-sm font-mono font-medium ${skill.color}`}>{skill.level}%</span>
            </div>

            <div className="relative">
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${skill.color.replace("text-", "bg-")} relative`}
                  initial={{ width: "0%" }}
                  whileInView={{ width: `${skill.level}%` }}
                  transition={{ duration: 1.5, delay: index * 0.1 + 0.5, ease: "easeOut" }}
                  viewport={{ once: true }}
                >
                  <motion.div
                    className={`absolute inset-0 ${skill.color.replace("text-", "bg-")} opacity-50 blur-sm`}
                    animate={{ opacity: isHovered ? [0.3, 0.8, 0.3] : 0.3 }}
                    transition={{ duration: 1.5, repeat: isHovered ? Number.POSITIVE_INFINITY : 0 }}
                  />
                </motion.div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-white/40 text-xs font-mono">{skill.projects} projects</span>
              <motion.div
                className={`w-2 h-2 rounded-full ${skill.color.replace("text-", "bg-")}`}
                animate={{ scale: isHovered ? [1, 1.3, 1] : 1 }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default function SkillsShowcase() {
  const skills = [
    {
      name: "Python Ecosystem",
      level: 95,
      category: "Backend",
      projects: 30,
      color: "text-green-400",
      description: "Django, FastAPI, Flask, DRF—architecting scalable backend systems and REST APIs.",
    },
    {
      name: "React & Next.js",
      level: 92,
      category: "Frontend",
      projects: 25,
      color: "text-blue-400",
      description: "Modern web interfaces with React, Next.js, TypeScript, and Tailwind CSS.",
    },
    {
      name: "Mobile Development",
      level: 88,
      category: "Mobile",
      projects: 18,
      color: "text-cyan-400",
      description: "Cross-platform apps with React Native and Flutter, plus PWA development.",
    },
    {
      name: "AI & ML Integration",
      level: 85,
      category: "AI/ML",
      projects: 12,
      color: "text-purple-400",
      description: "LLMs, LangChain, Scikit-Learn—integrating intelligent features into applications.",
    },
    {
      name: "Cybersecurity",
      level: 88,
      category: "Security",
      projects: 15,
      color: "text-red-400",
      description: "Penetration testing with Metasploit, Burp Suite, vulnerability assessment and network security.",
    },
    {
      name: "System Architecture",
      level: 90,
      category: "Design",
      projects: 28,
      color: "text-yellow-400",
      description: "Microservices, design patterns, scalable system design, and API architecture.",
    },
    {
      name: "Real-time Systems",
      level: 87,
      category: "Backend",
      projects: 16,
      color: "text-orange-400",
      description: "WebSockets, Celery task queues, live data synchronization and event-driven architecture.",
    },
    {
      name: "Database & Caching",
      level: 89,
      category: "Infrastructure",
      projects: 26,
      color: "text-teal-400",
      description: "PostgreSQL, MySQL, Redis—database optimization and performance tuning.",
    },
    {
      name: "DevOps & Cloud",
      level: 82,
      category: "Infrastructure",
      projects: 20,
      color: "text-indigo-400",
      description: "Docker, Linux server management, Nginx, Apache, and deployment automation.",
    },
  ]

  return (
    <section className="py-32 px-8 relative bg-black">
      <div className="max-w-7xl mx-auto">
        <motion.div
          className="text-center mb-20"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          viewport={{ once: true }}
        >
          <h2 className="text-6xl md:text-7xl font-light text-white mb-8 tracking-tight leading-none font-mono">
            Technical Proficiency
          </h2>
          <div className="flex items-center justify-center space-x-4 mb-8">
            <div className="w-16 h-px bg-gradient-to-r from-transparent via-red-500/60 to-red-500/30"></div>
            <div className="w-2 h-2 bg-red-500/60 rotate-45"></div>
            <div className="w-16 h-px bg-gradient-to-l from-transparent via-red-500/60 to-red-500/30"></div>
          </div>
          <p className="text-lg text-white/50 max-w-2xl mx-auto font-light leading-relaxed font-mono">
            Measurable expertise across full-stack development, AI integration, and security—backed by real-world projects.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {skills.map((skill, index) => (
            <SkillCard key={index} skill={skill} index={index} />
          ))}
        </div>

        {/* TryHackMe Profile Section - Clean Centered Design */}
        <motion.div
          className="mt-24 text-center"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.3 }}
          viewport={{ once: true }}
        >
          {/* Header */}
          <div className="flex items-center justify-center space-x-3 mb-8">
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <Shield className="w-8 h-8 text-red-400" />
            </motion.div>
            <h3 className="text-3xl font-light text-white font-mono">Cybersecurity Profile</h3>
          </div>

          {/* Decorative line */}
          <div className="flex items-center justify-center space-x-4 mb-12">
            <div className="w-24 h-px bg-gradient-to-r from-transparent via-red-500/40 to-red-500/20"></div>
            <div className="w-1.5 h-1.5 bg-red-500/60 rotate-45"></div>
            <div className="w-24 h-px bg-gradient-to-l from-transparent via-red-500/40 to-red-500/20"></div>
          </div>
          
          {/* Badge Display */}
          <motion.div 
            className="flex justify-center items-center mb-8"
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.3 }}
          >
            <div className="relative">
              {/* Glow effect behind badge */}
              <div className="absolute inset-0 bg-red-500/10 blur-3xl rounded-full scale-150"></div>
              
              <iframe 
                src="https://tryhackme.com/api/v2/badges/public-profile?userPublicId=1257602" 
                style={{ 
                  border: 'none', 
                  width: '100%', 
                  maxWidth: '500px',
                  height: '150px',
                  position: 'relative'
                }}
                title="TryHackMe Profile Badge"
                className="rounded-lg"
              />
            </div>
          </motion.div>
          
          {/* Call to action link */}
          <motion.a 
            href="https://tryhackme.com/p/sameer266"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-2 px-6 py-3 bg-white/[0.03] hover:bg-white/[0.06] border border-red-400/20 hover:border-red-400/40 rounded-lg transition-all duration-300 group"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
          >
            <span className="text-red-400 font-mono text-sm font-medium">View Full TryHackMe Profile</span>
            <ExternalLink className="w-4 h-4 text-red-400 group-hover:translate-x-1 transition-transform duration-300" />
          </motion.a>

          {/* Bottom decorative element */}
          <motion.div
            className="mt-12 flex justify-center"
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            viewport={{ once: true }}
          >
            <div className="flex items-center space-x-2">
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1 h-1 bg-red-400/40 rounded-full"
                  animate={{ opacity: [0.2, 0.8, 0.2] }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}