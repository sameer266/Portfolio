"use client"

import { motion } from "framer-motion"

export default function SkillsSection() {
  const skillCategories = [
    {
      title: "Frontend Development",
      skills: ["React", "Next.js", "React Native", "Flutter", "JavaScript (ES6+)", "Tailwind CSS", "Framer Motion"],
    },
    {
      title: "Backend Development",
      skills: ["Django", "Django REST Framework", "Python", "Node.js", "WebSockets", "Celery", "REST APIs", "JWT & OAuth"],
    },
    {
      title: "Mobile Development",
      skills: ["React Native", "Flutter", "Progressive Web Apps (PWA)", "Cross-platform Development"],
    },
    {
      title: "AI & Machine Learning",
      skills: ["Hugging Face LLMs", "LangChain", "Scikit-Learn", "Pandas", "NumPy", "AI Integration"],
    },
    {
      title: "Database & Infrastructure",
      skills: ["PostgreSQL", "MySQL", "Docker", "Linux", "Apache", "Nginx", "Vercel", "cPanel"],
    },
    {
      title: "Cybersecurity & Networking",
      skills: ["Network Security", "Nmap", "Wireshark", "Burp Suite", "Metasploit", "Nessus", "Cisco Packet Tracer", "Vulnerability Assessment"],
    },
    {
      title: "Architecture & Design",
      skills: ["System Design", "Software Architecture", "API Design", "Microservices", "Real-time Systems", "Scalable Solutions"],
    },
  ]

  return (
    <section id="skills" className="py-32 px-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <motion.div
          className="text-center mb-20"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl md:text-5xl font-light text-gray-900 mb-6 tracking-tight">Skills & Technologies</h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto font-light leading-relaxed">
            A comprehensive toolkit spanning full-stack development, mobile apps, AI integration, and cybersecurity—bringing secure, scalable, and intelligent solutions to life.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-12">
          {skillCategories.map((category, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: index * 0.15 }}
              viewport={{ once: true }}
              className="bg-white p-8 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300"
            >
              <h3 className="text-xl font-light text-gray-900 mb-6 tracking-wide border-b border-gray-200 pb-3">
                {category.title}
              </h3>

              <div className="space-y-3">
                {category.skills.map((skill, skillIndex) => (
                  <motion.div
                    key={skillIndex}
                    className="flex items-center space-x-3"
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: skillIndex * 0.08 }}
                    viewport={{ once: true }}
                  >
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full flex-shrink-0" />
                    <span className="text-gray-700 font-light text-sm">{skill}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}