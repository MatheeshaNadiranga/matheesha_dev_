import { PROJECTS } from './projects'

export const DISCIPLINES = [
  { name: 'Electronics', color: '#45e6ff' },
  { name: 'Embedded', color: '#a98bff' },
  { name: 'Software', color: '#5df2a9' },
]

export type Skill = { name: string; group: number; match?: RegExp }

// "match" finds the skill in the project tech lists.
export const SKILLS: Skill[] = [
  { name: 'Circuit Design', group: 0, match: /Prototype|Altium/ },
  { name: 'PCB Design', group: 0, match: /PCB|Altium/ },
  { name: 'Altium Designer', group: 0, match: /Altium/ },
  { name: 'KiCad', group: 0 },
  { name: 'Analog Design', group: 0, match: /0–10V|Signal Acquisition|Audio Electronics/ },
  { name: 'Power Electronics', group: 0, match: /Power Electronics|DC-DC/ },
  { name: 'Battery Systems', group: 0, match: /Battery/ },
  { name: 'Industrial Control', group: 0, match: /24V|4–20mA/ },
  { name: 'SolidWorks', group: 0 },
  { name: 'Test & Measurement', group: 0, match: /Signal Acquisition/ },
  { name: 'STM32', group: 1, match: /STM32/ },
  { name: 'ESP32', group: 1, match: /ESP32/ },
  { name: 'AVR', group: 1, match: /ATmega/ },
  { name: 'PIC', group: 1 },
  { name: 'Embedded C', group: 1, match: /Embedded C\b|Firmware/ },
  { name: 'UART / SPI / I²C', group: 1, match: /UART|SPI|I²C/ },
  { name: 'RS485', group: 1, match: /RS485/ },
  { name: 'MQTT / IoT', group: 1, match: /MQTT|IoT/ },
  { name: 'RTOS', group: 1 },
  { name: 'Firmware', group: 1, match: /Firmware|Embedded C\b/ },
  { name: 'JavaScript', group: 2 },
  { name: 'TypeScript', group: 2 },
  { name: 'React', group: 2, match: /React/ },
  { name: 'Node.js', group: 2 },
  { name: 'Python', group: 2 },
  { name: 'Java', group: 2 },
  { name: 'Spring Boot', group: 2 },
  { name: 'MySQL', group: 2 },
  { name: 'REST APIs', group: 2 },
  { name: 'Git / GitHub', group: 2 },
]

const pairs: [string, string][] = [
  ['Circuit Design', 'PCB Design'], ['PCB Design', 'Altium Designer'], ['PCB Design', 'KiCad'],
  ['Circuit Design', 'Analog Design'], ['Analog Design', 'Test & Measurement'],
  ['Power Electronics', 'Battery Systems'], ['Circuit Design', 'Power Electronics'],
  ['Industrial Control', 'Analog Design'], ['SolidWorks', 'PCB Design'],
  ['PCB Design', 'STM32'], ['PCB Design', 'ESP32'], ['Industrial Control', 'RS485'],
  ['Battery Systems', 'Firmware'], ['Test & Measurement', 'Python'],
  ['STM32', 'Embedded C'], ['STM32', 'RTOS'], ['STM32', 'RS485'], ['ESP32', 'MQTT / IoT'],
  ['AVR', 'Embedded C'], ['PIC', 'Embedded C'], ['Embedded C', 'Firmware'],
  ['UART / SPI / I²C', 'Firmware'], ['RS485', 'UART / SPI / I²C'],
  ['MQTT / IoT', 'Node.js'], ['MQTT / IoT', 'REST APIs'], ['Firmware', 'Git / GitHub'],
  ['JavaScript', 'TypeScript'], ['TypeScript', 'React'], ['JavaScript', 'Node.js'],
  ['React', 'REST APIs'], ['Node.js', 'REST APIs'], ['Java', 'Spring Boot'],
  ['Spring Boot', 'MySQL'], ['Spring Boot', 'REST APIs'], ['Node.js', 'MySQL'],
]
const indexOf = (name: string) => SKILLS.findIndex(skill => skill.name === name)

export const SKILL_LINKS = pairs.map(([a, b]) => [indexOf(a), indexOf(b)])

export function connectedSkills(index: number) {
  return SKILL_LINKS.filter(link => link.includes(index)).map(([a, b]) => a === index ? b : a)
}

export function projectsUsing({ match }: Skill) {
  return match ? PROJECTS.filter(project => project.tech.some(tech => match.test(tech))) : []
}
