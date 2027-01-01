"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Calendar,
  GraduationCap,
  Briefcase,
  Code2,
  Brain,
  Shield,
} from "lucide-react";

export default function AboutSection() {
  return (
    <section id="about" className="py-32 px-8 relative">
      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          className="grid lg:grid-cols-12 gap-16 items-start"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2 }}
          viewport={{ once: true }}
        >
          {/* Left Column */}
          <div className="lg:col-span-7">
            <motion.div
              className="mb-16"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2 }}
              viewport={{ once: true }}
            >
              <h2 className="text-7xl md:text-8xl font-light text-white mb-8 tracking-tight leading-none font-serif-display">
                About
              </h2>
              <div className="w-24 h-px bg-gradient-to-r from-white/40 to-transparent"></div>
            </motion.div>

            <motion.div
              className="space-y-8 text-white/70 font-light leading-relaxed text-lg font-sans-body"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.4 }}
              viewport={{ once: true }}
            >
              <p className="text-xl text-white/80 leading-relaxed">
                I'm a{" "}
                <span className="text-white font-medium">
                  Software Developer
                </span>{" "}
                who thinks in systems, designs in flows, and codes in solutions.
                Whether it's architecting a multivendor marketplace or building
                real-time ride-sharing logic, I approach every challenge by
                understanding the problem deeply before writing a single line of
                code.
              </p>

              <p>
                My foundation is{" "}
                <span className="text-white font-medium">Python</span>—Django,
                Django REST Framework, and Node.js form my backend arsenal. I architect RESTful
                APIs that scale, implement WebSocket connections for real-time
                interactions, and orchestrate background processes with Celery.
                But technology is just the tool; what drives me is crafting
                elegant solutions to complex problems.
              </p>

              <p>
                On the frontend, I build experiences that feel natural using{" "}
                <span className="text-white font-medium">
                  React, Next.js, and React Native
                </span>
                . I've shipped cross-platform mobile apps with Flutter, created
                progressive web applications, and ensured every interface is not
                just functional, but intuitive. My design philosophy? Users
                shouldn't have to think—the interface should guide them.
              </p>

              <p>
                What truly excites me is{" "}
                <span className="text-white font-medium">AI integration</span>.
                I work with Large Language Models through Hugging Face and
                LangChain, build machine learning pipelines with Scikit-Learn,
                and process data at scale with Pandas and NumPy. I see AI not as
                magic, but as a powerful tool that—when integrated
                thoughtfully—can transform how applications understand and serve
                their users.
              </p>

              <p>
                Security is woven into my development DNA. With expertise in{" "}
                <span className="text-white font-medium">
                  cybersecurity and networking
                </span>
                , I don't just build features—I build fortresses. From
                penetration testing with Metasploit to network analysis with
                Wireshark, I approach security proactively, identifying
                vulnerabilities before they become problems.
              </p>

              <p className="text-white/60 italic border-l-2 border-white/20 pl-6">
                My approach: Think in architectures. Design in user flows. Code
                in clarity. Test in scenarios. Deploy with confidence. Every
                system I build tells a story of thoughtful design decisions,
                clean logic, and scalable patterns.
              </p>

              {/* What Drives Me */}
              <motion.div
                className="pt-6 space-y-4"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: 0.6 }}
                viewport={{ once: true }}
              >
                <div className="flex items-start space-x-4">
                  <Code2 className="w-5 h-5 text-white/40 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="text-white/90 font-medium mb-1">
                      Code Quality
                    </h4>
                    <p className="text-white/60 text-sm">
                      Clean, maintainable, and self-documenting code that other
                      developers enjoy working with
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <Brain className="w-5 h-5 text-white/40 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="text-white/90 font-medium mb-1">
                      Problem Solving
                    </h4>
                    <p className="text-white/60 text-sm">
                      Breaking down complex challenges into elegant, scalable
                      solutions through system thinking
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <Shield className="w-5 h-5 text-white/40 mt-1 flex-shrink-0" />
                  <div>
                    <h4 className="text-white/90 font-medium mb-1">
                      Security First
                    </h4>
                    <p className="text-white/60 text-sm">
                      Building applications that are secure by design, not as an
                      afterthought
                    </p>
                  </div>
                </div>
              </motion.div>

             
            </motion.div>
          </div>

          {/* Right Column - Education & Skills */}
          <div className="lg:col-span-5 space-y-8">
            {/* Education */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.6 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/[0.02] backdrop-blur-sm border-white/10 hover:bg-white/[0.04] transition-all duration-500">
                <CardContent className="p-8">
                  <div className="flex items-center space-x-3 mb-6">
                    <GraduationCap className="w-6 h-6 text-white/60" />
                    <h3 className="text-xl font-light text-white font-sans-modern">
                      Education
                    </h3>
                  </div>

                  <div className="space-y-6">
                    <div className="border-l-2 border-white/10 pl-6">
                      <div className="flex items-center space-x-3 mb-2">
                        <Calendar className="w-4 h-4 text-white/40" />
                        <span className="text-white/40 text-sm font-sans-modern">
                          2022 - 2026
                        </span>
                      </div>
                      <h4 className="text-white font-medium text-lg font-sans-modern mb-2">
                        Bachelor in Computer Application
                      </h4>
                      <p className="text-white/60 text-sm font-sans-body">
                        Tribhuvan University
                      </p>
                      <p className="text-white/50 text-sm font-sans-body mt-1">
                        Learning theory while shipping production code
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Experience */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.8 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/[0.02] backdrop-blur-sm border-white/10 hover:bg-white/[0.04] transition-all duration-500">
                <CardContent className="p-8">
                  <div className="flex items-center space-x-3 mb-6">
                    <Briefcase className="w-6 h-6 text-white/60" />
                    <h3 className="text-xl font-light text-white font-sans-modern">
                      Experience
                    </h3>
                  </div>

                  <div className="border-l-2 border-white/10 pl-6">
                    <div className="flex items-center space-x-3 mb-2">
                      <Calendar className="w-4 h-4 text-white/40" />
                      <span className="text-white/40 text-sm font-sans-modern">
                        2025 - Present
                      </span>
                    </div>
                    <h4 className="text-white font-medium text-lg font-sans-modern mb-2">
                      Full-Stack and AI Developer
                    </h4>
                    <p className="text-white/60 text-sm font-sans-body mb-3">
                      Gyrovi · Client: Ella Baché Australia
                    </p>
                    <p className="text-white/50 text-sm font-sans-body leading-relaxed">
                      Shopify features, AI agents and an AI skin quiz for an
                      Australian skincare brand, plus the integrations and
                      support that keep the shop running.
                    </p>
                    <p className="text-white/50 text-sm font-sans-body leading-relaxed mt-4">
                      Before that: Full-Stack Developer at Kitwosd, 2024 - 2025
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Core Stack */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 1 }}
              viewport={{ once: true }}
            >
              <Card className="bg-white/[0.02] backdrop-blur-sm border-white/10 hover:bg-white/[0.04] transition-all duration-500">
                <CardContent className="p-8">
                  <h3 className="text-xl font-light text-white font-sans-modern mb-6">
                    Technical Arsenal
                  </h3>

                  <div className="space-y-6">
                    <div>
                      <h4 className="text-white/80 font-medium text-sm font-sans-modern mb-3">
                        Backend & APIs
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "Python",
                          "Django",
                          "Node.js",
                          "DRF",
                          "REST APIs",
                          "WebSockets",
                          "Celery",
                        ].map((skill, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs border-white/20 text-white/60 bg-white/[0.02] font-sans-body hover:bg-white/[0.05] transition-colors"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-white/80 font-medium text-sm font-sans-modern mb-3">
                        Frontend & Mobile
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "React",
                          "Next.js",
                          "React Native",
                          "Flutter",
                          "TypeScript",
                          "Tailwind CSS",
                          "Remix",
                          "Shopify",
                        ].map((skill, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs border-white/20 text-white/60 bg-white/[0.02] font-sans-body hover:bg-white/[0.05] transition-colors"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-white/80 font-medium text-sm font-sans-modern mb-3">
                        AI & Machine Learning
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "AI agents",
                          "RAG",
                          "LangGraph",
                          "MCP",
                          "Hugging Face",
                          "LangChain",
                          "Scikit-learn",
                          "Pandas",
                          "NumPy",
                          "ChromaDB",
                        ].map((skill, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs border-white/20 text-white/60 bg-white/[0.02] font-sans-body hover:bg-white/[0.05] transition-colors"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-white/80 font-medium text-sm font-sans-modern mb-3">
                        Security & Network
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "Penetration Testing",
                          "Nmap",
                          "Burp Suite",
                          "Metasploit",
                          "Wireshark",
                          "OWASP ZAP",
                        ].map((skill, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs border-white/20 text-white/60 bg-white/[0.02] font-sans-body hover:bg-white/[0.05] transition-colors"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-white/80 font-medium text-sm font-sans-modern mb-3">
                        Architecture & DevOps
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "System Design",
                          "Microservices",
                          "Docker",
                          "PostgreSQL",
                          "Redis",
                          "Linux",
                          "Nginx",
                          "Google Cloud",
                        ].map((skill, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs border-white/20 text-white/60 bg-white/[0.02] font-sans-body hover:bg-white/[0.05] transition-colors"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-white/80 font-medium text-sm font-sans-modern mb-3">
                        Principles & Practices
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {[
                          "Clean Code",
                          "Design Patterns",
                          "TDD",
                          "Agile",
                          "API Design",
                          "Performance Optimization",
                        ].map((skill, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="text-xs border-white/20 text-white/60 bg-white/[0.02] font-sans-body hover:bg-white/[0.05] transition-colors"
                          >
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </motion.div>
      </div>
      <div className="fixed left-0 top-1/2 -translate-y-1/2 z-50 flex flex-col items-center">
        <span className="text-gray-400 font-semibold ml-1 text-base tracking-[0.25em] select-none [writing-mode:vertical-lr] [text-orientation:mixed] font-sans-modern antialiased">
          sameerbaiju792@gmail.com
        </span>
      </div>
    </section>
  );
}
