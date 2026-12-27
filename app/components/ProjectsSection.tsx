"use client"

import { motion, useInView } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ExternalLink, Github, Calendar, Code2 } from "lucide-react"
import { useRef } from "react"

export default function ProjectsSection() {
  const headerRef = useRef(null)
  const isInView = useInView(headerRef, { once: true, margin: "-100px" })

  const projects = [
    {
      id: 1,
      title: "GoSewa - Bus Ticket Booking System",
      description:
        "Real-time bus reservation platform handling live seat availability, instant bookings, and payment processing. Built with WebSocket technology for synchronized updates across multiple users, ensuring no double bookings and seamless reservation experience.",
      tech: ["Django", "React", "WebSockets", "PostgreSQL", "Celery", "Payment Gateway"],
      link: "https://gosewa.com.np/",
      github: null,
      featured: true,
      date: "2024",
      status: "Production",
      impact: "Managing thousands of daily bookings",
    },
    {
      id: 2,
      title: "Hello Bajar - Multi-Vendor E-commerce",
      description:
        "Complete multivendor marketplace supporting electronics, fashion, food, and health products. Features vendor onboarding, product management across categories, real-time inventory tracking, and integrated payment systems serving a growing customer base.",
      tech: ["Django", "React", "DRF", "PostgreSQL", "Redis", "Payment API"],
      link: "https://hellobajar.com/",
      github: null,
      featured: true,
      date: "Oct 2024",
      status: "Production",
      impact: "Multiple vendors, diverse product catalog",
    },
    {
      id: 3,
      title: "NepNeed - Multi-Service Marketplace",
      description:
        "Unified platform connecting ride-sharing, freelance services, and product marketplace. Implements custom role-based access, KYC verification, real-time booking system, driver-passenger matching algorithms, and support for multiple payment methods including prepaid, COD, and digital wallets.",
      tech: ["Django", "React", "WebSockets", "REST API", "Geolocation", "KYC Integration"],
      link: "https://ineed.alsamainternational.com/",
      github: null,
      featured: true,
      date: "Feb 2023",
      status: "Production",
      impact: "Riders, freelancers, and vendors ecosystem",
    },
    {
      id: 4,
      title: "Nepal Recycle Bank",
      description:
        "Digital waste management platform revolutionizing recycling behavior through gamification. Users schedule pickups for recyclables, earn reward points, and track their environmental impact—promoting sustainable practices through technology.",
      tech: ["Django", "React", "Geolocation", "Reward System", "PostgreSQL"],
      link: "https://nepalrecyclebank.com/",
      github: null,
      featured: true,
      date: "2024",
      status: "Production",
      impact: "Environmental sustainability initiative",
    },
    {
      id: 5,
      title: "CDN Nepal - NGO Platform",
      description:
        "Responsive web platform showcasing community programs in education, health, nutrition, and social empowerment. Built with React and Django REST Framework to help CDN Nepal engage the community and provide project information.",
      tech: ["React", "Django REST Framework", "Tailwind CSS", "PostgreSQL"],
      link: "https://cdnepal.org.np",
      github: null,
      featured: false,
      date: "2024",
      status: "Live",
      impact: "Community engagement platform",
    },
    {
      id: 6,
      title: "GoSewa Ride Sharing",
      description:
        "Backend architecture for real-time ride-sharing platform. Handles dynamic routing, driver-passenger matching algorithms, trip coordination, and demand-based allocation. Currently in active development with complex real-time coordination logic.",
      tech: ["Django", "WebSockets", "Celery", "PostgreSQL", "Redis", "Geolocation"],
      link: null,
      github: null,
      featured: false,
      date: "Ongoing",
      status: "Development",
      impact: "Real-time transportation solution",
    },
    {
      id: 7,
      title: "Gaupalika Management System",
      description:
        "Centralized municipal management system enabling ward-level data entry for households, families, and health records. Provides real-time census tracking, statistical dashboards, and data-driven insights for better public service planning.",
      tech: ["Django", "PostgreSQL", "Bootstrap", "Chart.js", "Excel Export"],
      link: "https://gaupalika.alsamainternational.com/",
      github: null,
      featured: false,
      date: "Feb 2024",
      status: "Production",
      impact: "Municipal census and planning",
    },
    {
      id: 8,
      title: "Legend Nepal - Social Service Platform",
      description:
        "Content-driven community platform showcasing programs, news, events, and volunteer opportunities. Built to engage users with social initiatives and facilitate community participation.",
      tech: ["Django", "HTML/CSS", "JavaScript", "PostgreSQL"],
      link: "https://legendnepal.alsamainternational.com",
      github: null,
      featured: false,
      date: "2023",
      status: "Live",
      impact: "Community service platform",
    },
    {
      id: 9,
      title: "School Management System",
      description:
        "Comprehensive school administration system deployed in real educational environment. Manages student records, attendance tracking, fee collection, staff management, exam results, and generates detailed administrative reports—streamlining daily operations.",
      tech: ["React", "Django REST Framework", "PostgreSQL", "Report Generation"],
      link: null,
      github: "https://github.com/sameer266/school-management",
      featured: false,
      date: "2023",
      status: "Deployed",
      impact: "Active school deployment",
    },
    {
      id: 10,
      title: "WordPress Security Scanner",
      description:
        "Advanced security analysis tool for WordPress installations. Performs comprehensive vulnerability assessment, plugin security checks, configuration audits, and generates detailed security reports. Built for cybersecurity professionals and site administrators.",
      tech: ["Python", "WordPress API", "Security Analysis", "Threat Detection"],
      link: null,
      github: "https://github.com/sameer266/advance-wordpress-security-scanner",
      featured: false,
      date: "2024",
      status: "Open Source",
      impact: "Security research tool",
    },
    {
      id: 11,
      title: "Facebook Auto Post Bot",
      description:
        "Automation tool for scheduled Facebook posting with support for multiple accounts, content scheduling, and post analytics. Helps businesses and content creators maintain consistent social media presence.",
      tech: ["Python", "Facebook API", "Selenium", "Task Scheduling"],
      link: null,
      github: "https://github.com/sameer266/bots_news_post_fb",
      featured: false,
      date: "2023",
      status: "Open Source",
      impact: "Social media automation",
    },
    {
      id: 12,
      title: "Bhaktapur City Portal",
      description:
        "Localized news and information portal for Bhaktapur with decentralized content management. Ward representatives can independently post local news, cultural events, food spots, and public notices—enabling community-driven content.",
      tech: ["Django", "Bootstrap", "SQLite", "CMS"],
      link: "https://bhaktapur-sameer.vercel.app/",
      github: null,
      featured: false,
      date: "2023",
      status: "Live",
      impact: "Local news platform",
    },
  ]

  return (
    <section id="projects" className="py-32 px-8 bg-white/[0.01] relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          ref={headerRef}
          className="text-center mb-20"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.17, 0.55, 0.55, 1] }}
        >
          <div className="inline-flex items-center space-x-2 mb-6">
            <Code2 className="w-8 h-8 text-white/60" />
            <span className="text-white/50 font-mono text-sm tracking-wider">PORTFOLIO</span>
          </div>
          
          <h2 className="text-6xl md:text-7xl font-light text-white mb-8 tracking-tight leading-none font-serif-display">
            Built & Deployed
          </h2>
          <div className="flex items-center justify-center space-x-4 mb-8">
            <div className="w-16 h-px bg-gradient-to-r from-transparent via-white/40 to-white/20"></div>
            <div className="w-2 h-2 bg-white/40 rotate-45"></div>
            <div className="w-16 h-px bg-gradient-to-l from-transparent via-white/40 to-white/20"></div>
          </div>
          <p className="text-lg text-white/60 max-w-3xl mx-auto font-light leading-relaxed font-sans-body">
            Production applications serving real users—from e-commerce platforms handling thousands of transactions to AI-powered tools and security scanners. Each project solves real problems with clean architecture and scalable design.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: index * 0.05 }}
              viewport={{ once: true, margin: "-50px" }}
              className="group"
            >
              <Card className="bg-white/[0.02] backdrop-blur-sm border-white/10 hover:bg-white/[0.04] hover:border-white/20 transition-all duration-500 h-full">
                <CardContent className="p-8">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center space-x-3">
                      {project.featured && (
                        <Badge className="bg-gradient-to-r from-white/10 to-white/5 text-white border-white/20 font-sans-body text-xs">
                          Featured
                        </Badge>
                      )}
                      <Badge
                        variant="outline"
                        className={`text-xs border-white/20 font-sans-body ${
                          project.status === "Production" 
                            ? "text-green-400 border-green-400/30 bg-green-400/5" 
                            : project.status === "Development"
                            ? "text-yellow-400 border-yellow-400/30 bg-yellow-400/5"
                            : "text-white/60 bg-white/[0.02]"
                        }`}
                      >
                        {project.status}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-2 text-white/40 text-sm font-sans-body">
                      <Calendar className="w-4 h-4" />
                      <span>{project.date}</span>
                    </div>
                  </div>

                  <h3 className="text-2xl font-medium text-white mb-3 font-sans-modern group-hover:text-white/90 transition-colors">
                    {project.title}
                  </h3>

                  {project.impact && (
                    <p className="text-white/40 text-sm font-mono mb-4 italic">
                      {project.impact}
                    </p>
                  )}

                  <p className="text-white/60 font-light leading-relaxed mb-6 font-sans-body text-sm">
                    {project.description}
                  </p>

                  <div className="flex flex-wrap gap-2 mb-6">
                    {project.tech.map((tech, techIndex) => (
                      <Badge
                        key={techIndex}
                        variant="outline"
                        className="text-xs border-white/20 text-white/50 bg-white/[0.02] font-sans-body hover:bg-white/[0.05] transition-colors"
                      >
                        {tech}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex space-x-4">
                    {project.link && (
                      <Button
                        size="sm"
                        className="bg-white/[0.05] hover:bg-white/10 backdrop-blur-sm border border-white/20 text-white font-sans-modern text-xs transition-all"
                        asChild
                      >
                        <a href={project.link} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-3 h-3 mr-2" />
                          Live Project
                        </a>
                      </Button>
                    )}
                    {project.github && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-white/20 text-white hover:bg-white/5 font-sans-modern text-xs bg-transparent transition-all"
                        asChild
                      >
                        <a href={project.github} target="_blank" rel="noopener noreferrer">
                          <Github className="w-3 h-3 mr-2" />
                          Source Code
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* GitHub Profile CTA */}
        <motion.div
          className="mt-16 text-center"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.3 }}
          viewport={{ once: true }}
        >
          <div className="inline-block bg-white/[0.02] backdrop-blur-sm border border-white/10 rounded-lg px-8 py-6 hover:bg-white/[0.04] transition-all duration-300">
            <p className="text-white/60 font-mono text-sm leading-relaxed mb-4">
              More projects and open-source contributions available on GitHub
            </p>
            <Button
              className="bg-white/[0.05] hover:bg-white/10 backdrop-blur-sm border border-white/20 text-white font-sans-modern"
              asChild
            >
              <a href="https://github.com/sameer266" target="_blank" rel="noopener noreferrer">
                <Github className="w-4 h-4 mr-2" />
                View GitHub Profile
              </a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}