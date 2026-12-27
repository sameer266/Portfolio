import { Mukta, Yatra_One } from "next/font/google"
import TownExperience from "./components/town/TownExperience"
import TownText from "./components/town/TownText"

const display = Yatra_One({ weight: "400", subsets: ["latin", "devanagari"], variable: "--font-display", display: "swap" })
const body = Mukta({ weight: ["400", "500", "700"], subsets: ["latin", "devanagari"], variable: "--font-body", display: "swap" })

export default function Page() {
  return (
    <div className={`${display.variable} ${body.variable}`}>
      <TownExperience displayFont={display.style.fontFamily}>
        <TownText />
      </TownExperience>
    </div>
  )
}
