import { useEffect, useRef } from "react"

export default function FallingDotsBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvasElement = canvasRef.current
    if (!canvasElement) return

    const context = canvasElement.getContext("2d")
    if (!context) return

    // Non-null types so the classes and callbacks below can use them safely
    const canvas: HTMLCanvasElement = canvasElement
    const ctx: CanvasRenderingContext2D = context

    let scrollY = 0
    let time = 0

    const resizeCanvas = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    resizeCanvas()
    window.addEventListener("resize", resizeCanvas)

    const handleScroll = () => {
      scrollY = window.scrollY
    }

    window.addEventListener("scroll", handleScroll)

    class Particle {
      x: number
      y: number
      size: number
      baseY: number
      speed: number
      opacity: number
      maxOpacity: number
      type: "star" | "comet" | "dot"
      pulseSpeed: number
      drift: number
      driftSpeed: number
      color: string
      rotation: number
      rotationSpeed: number
      trail: Array<{ x: number; y: number; opacity: number }>

      constructor() {
        this.x = Math.random() * canvas.width
        this.baseY = -Math.random() * canvas.height * 2
        this.y = this.baseY
        
        const typeRand = Math.random()
        if (typeRand > 0.92) {
          this.type = "comet"
          this.size = Math.random() * 3 + 2
          this.speed = Math.random() * 0.8 + 0.5
          this.maxOpacity = Math.random() * 0.4 + 0.5
        } else if (typeRand > 0.65) {
          this.type = "star"
          this.size = Math.random() * 2 + 1.5
          this.speed = Math.random() * 0.2 + 0.05
          this.maxOpacity = Math.random() * 0.6 + 0.3
        } else {
          this.type = "dot"
          this.size = Math.random() * 2 + 1
          this.speed = Math.random() * 0.3 + 0.1
          this.maxOpacity = Math.random() * 0.4 + 0.2
        }
        
        this.opacity = this.maxOpacity
        this.pulseSpeed = Math.random() * 2 + 1
        this.drift = 0
        this.driftSpeed = Math.random() * 0.02 + 0.01
        this.rotation = Math.random() * Math.PI * 2
        this.rotationSpeed = (Math.random() - 0.5) * 0.02
        this.trail = []
        
        const colorRand = Math.random()
        if (colorRand > 0.92) {
          this.color = "#bfdbfe" // Light blue
        } else if (colorRand > 0.85) {
          this.color = "#ddd6fe" // Light purple
        } else if (colorRand > 0.8) {
          this.color = "#fef3c7" // Light yellow
        } else {
          this.color = "#ffffff"
        }
      }

      update(deltaTime: number) {
        this.y = this.baseY + scrollY * this.speed + (time * this.speed * 10)
        this.drift = Math.sin(time * this.driftSpeed) * 15
        
        if (this.type === "comet") {
          this.drift += Math.cos(time * 0.5) * 30
          this.opacity = this.maxOpacity * (0.8 + Math.sin(time * 3) * 0.2)
          
          this.trail.push({ 
            x: this.x + this.drift, 
            y: this.y, 
            opacity: this.opacity 
          })
          if (this.trail.length > 15) this.trail.shift()
        } else if (this.type === "star") {
          this.rotation += this.rotationSpeed
          this.opacity = this.maxOpacity * (0.6 + Math.sin(time * this.pulseSpeed) * 0.4)
        } else {
          this.opacity = this.maxOpacity * (0.7 + Math.sin(time * this.pulseSpeed) * 0.3)
        }

        if (this.y > canvas.height + 100) {
          this.baseY = -this.size - Math.random() * 200
          this.x = Math.random() * canvas.width
          this.trail = []
        }
      }

      draw() {
        ctx.save()
        
        if (this.type === "comet") {
          this.trail.forEach((point, i) => {
            const trailOpacity = (i / this.trail.length) * this.opacity * 0.5
            ctx.globalAlpha = trailOpacity
            ctx.fillStyle = this.color
            const trailSize = this.size * (0.3 + (i / this.trail.length) * 0.7)
            ctx.beginPath()
            ctx.arc(point.x, point.y, trailSize / 2, 0, Math.PI * 2)
            ctx.fill()
          })
          
          ctx.globalAlpha = this.opacity
          ctx.fillStyle = this.color
          ctx.shadowBlur = 10
          ctx.shadowColor = this.color
          ctx.beginPath()
          ctx.arc(this.x + this.drift, this.y, this.size / 2, 0, Math.PI * 2)
          ctx.fill()
        } else if (this.type === "star") {
          ctx.globalAlpha = this.opacity
          ctx.fillStyle = this.color
          ctx.shadowBlur = 8
          ctx.shadowColor = this.color
          
          const x = this.x + this.drift
          const y = this.y
          const spikes = 4
          const outerRadius = this.size
          const innerRadius = this.size * 0.5
          
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(this.rotation)
          ctx.beginPath()
          
          for (let i = 0; i < spikes * 2; i++) {
            const radius = i % 2 === 0 ? outerRadius : innerRadius
            const angle = (Math.PI / spikes) * i
            const px = Math.cos(angle) * radius
            const py = Math.sin(angle) * radius
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        } else {
          ctx.globalAlpha = this.opacity
          ctx.fillStyle = this.color
          const x = this.x + this.drift
          const y = this.y
          
          ctx.beginPath()
          ctx.arc(x, y, this.size / 2, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.restore()
      }
    }

    const particles: Particle[] = []
    const numParticles = 350

    for (let i = 0; i < numParticles; i++) {
      particles.push(new Particle())
    }

    let lastTime = Date.now()

    const animate = () => {
      const now = Date.now()
      const deltaTime = (now - lastTime) / 1000
      lastTime = now
      time += deltaTime

      // Deep black background with subtle gradient
      const gradient = ctx.createRadialGradient(
        canvas.width / 2, 
        canvas.height / 2, 
        0,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width
      )
      gradient.addColorStop(0, "#000000")
      gradient.addColorStop(0.5, "#000000")
      gradient.addColorStop(1, "#050510")
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      particles.sort((a, b) => {
        if (a.type === "comet") return 1
        if (b.type === "comet") return -1
        return a.opacity - b.opacity
      })

      particles.forEach((particle) => {
        particle.update(deltaTime)
        particle.draw()
      })

      requestAnimationFrame(animate)
    }

    animate()

    return () => {
      window.removeEventListener("resize", resizeCanvas)
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  return (
    <div className="fixed inset-0 z-0 pointer-events-none">
      <canvas ref={canvasRef} className="w-full h-full" />
      {/* Subtle vignette overlay */}
      <div className="absolute inset-0 bg-gradient-radial from-transparent via-transparent to-black/30" />
    </div>
  )
}