import ProjectStage from "@/components/ProjectStage";
import { useState } from "react";
import { motion } from "framer-motion";
import ProjectDeck from "@/components/ProjectDeck";
import ProjectModal from "@/components/ProjectModal";
import type { Project } from "@/data/projects";

export default function Projects() {
  const [selectedProject, setSelectedProject] =
    useState<Project | null>(null);

  return (
    <section
      id="selected-work"
      className="
        relative
        min-h-[100dvh]
        w-full
        overflow-hidden
        bg-transparent
        text-white
        pt-28
        sm:pt-32
        lg:pt-36
        pb-20
        sm:pb-28
        lg:pb-32
        px-4
        sm:px-6
        lg:px-12
        lg:pl-28
      "
    >
      {/* =====================================================
          BACKGROUND
      ===================================================== */}

      <div
        className="
          pointer-events-none
          absolute
          top-0
          right-0
          w-[350px]
          h-[350px]
          sm:w-[500px]
          sm:h-[500px]
          bg-cyan-500/5
          blur-[110px]
          sm:blur-[120px]
          rounded-full
          -z-10
        "
      />

      <div
        className="
          pointer-events-none
          absolute
          bottom-0
          left-0
          w-[350px]
          h-[350px]
          sm:w-[500px]
          sm:h-[500px]
          bg-purple-500/5
          blur-[110px]
          sm:blur-[120px]
          rounded-full
          -z-10
        "
      />

      <div className="relative max-w-7xl mx-auto">

        {/* =================================================
            HEADER
        ================================================= */}

        <header className="mb-10 sm:mb-14 lg:mb-16">

          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{
              once: true,
              amount: 0.2,
            }}
            transition={{
              duration: 0.6,
            }}
          >
            <p
              className="
                text-[11px]
                sm:text-[12px]
                font-mono
                uppercase
                tracking-[0.12em]
                sm:tracking-[0.12em]
                text-cyan-400
                mb-4
              "
            >
              Engineering Portfolio
            </p>

            <h1
              className="
                text-4xl
                sm:text-5xl
                md:text-6xl
                lg:text-7xl
                font-black
                tracking-[-0.05em]
                leading-[0.95]
                text-white
              "
            >
              Selected{" "}

              <span
                className="
                  text-transparent
                  bg-clip-text
                  bg-gradient-to-r
                  from-cyan-400
                  via-white
                  to-purple-500
                "
              >
                Works.
              </span>
            </h1>

            <p
              className="
                mt-5
                max-w-2xl
                text-sm
                sm:text-base
                text-white/70
                leading-relaxed
              "
            >
              A selection of electronics, embedded systems,
              PCB, firmware, IoT, industrial control, and
              software projects.
            </p>
          </motion.div>

        </header>

        <ProjectStage />

        <ProjectDeck onOpen={setSelectedProject} />

        {/* =================================================
            FOOTER
        ================================================= */}

        <motion.div
          initial={{
            opacity: 0,
          }}
          whileInView={{
            opacity: 1,
          }}
          viewport={{
            once: true,
          }}
          className="
            mt-12
            sm:mt-16
            text-center
            text-[11px]
            sm:text-[12px]
            font-mono
            uppercase
            tracking-[0.12em]
            text-white/60
          "
        >
          Hardware • Firmware • Software • Systems
        </motion.div>

      </div>

      {/* =====================================================
          PROJECT MODAL
      ===================================================== */}

      <ProjectModal
        project={selectedProject}
        onClose={() =>
          setSelectedProject(null)
        }
      />
    </section>
  );
}