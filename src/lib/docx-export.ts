import {
  AlignmentType,
  Document,
  Packer,
  Paragraph,
  TextRun
} from "docx"

import type { StructuredResumeDocument } from "../types/extension"

const createSectionHeading = (title: string) =>
  new Paragraph({
    spacing: {
      after: 140,
      before: 300
    },
    thematicBreak: true,
    children: [
      new TextRun({
        bold: true,
        size: 24,
        text: title.toUpperCase()
      })
    ]
  })

const createBullet = (text: string) =>
  new Paragraph({
    bullet: {
      level: 0
    },
    spacing: {
      after: 80
    },
    children: [
      new TextRun({
        size: 22,
        text
      })
    ]
  })

const sanitizeFilename = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

const joinInline = (parts: Array<string | undefined>) =>
  parts.filter(Boolean).join(" | ")

export const buildResumeDocx = async (resume: StructuredResumeDocument) => {
  const contactLine = joinInline([
    resume.email,
    resume.phone,
    resume.location,
    resume.linkedin,
    resume.portfolio
  ])

  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: {
        after: 120
      },
      children: [
        new TextRun({
          bold: true,
          size: 34,
          text: resume.fullName
        })
      ]
    })
  ]

  if (resume.headline) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {
          after: 120
        },
        children: [
          new TextRun({
            italics: true,
            size: 24,
            text: resume.headline
          })
        ]
      })
    )
  }

  if (contactLine) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: {
          after: 220
        },
        children: [
          new TextRun({
            size: 20,
            text: contactLine
          })
        ]
      })
    )
  }

  if (resume.summary) {
    children.push(createSectionHeading("Summary"))
    children.push(
      new Paragraph({
        spacing: {
          after: 120
        },
        children: [
          new TextRun({
            size: 22,
            text: resume.summary
          })
        ]
      })
    )
  }

  if (resume.skills?.length) {
    children.push(createSectionHeading("Skills"))

    resume.skills.forEach((group) => {
      children.push(
        new Paragraph({
          spacing: {
            after: 90
          },
          children: [
            new TextRun({
              bold: true,
              size: 22,
              text: `${group.category}: `
            }),
            new TextRun({
              size: 22,
              text: group.items.join(", ")
            })
          ]
        })
      )
    })
  }

  if (resume.experience?.length) {
    children.push(createSectionHeading("Experience"))

    resume.experience.forEach((entry) => {
      children.push(
        new Paragraph({
          spacing: {
            after: 70
          },
          children: [
            new TextRun({
              bold: true,
              size: 24,
              text: entry.title
            }),
            new TextRun({
              size: 24,
              text: ` | ${entry.company}`
            })
          ]
        })
      )

      const experienceMeta = joinInline([entry.location, entry.dateRange])

      if (experienceMeta) {
        children.push(
          new Paragraph({
            spacing: {
              after: 70
            },
            children: [
              new TextRun({
                italics: true,
                size: 20,
                text: experienceMeta
              })
            ]
          })
        )
      }

      entry.bullets.forEach((bullet) => {
        children.push(createBullet(bullet))
      })
    })
  }

  if (resume.projects?.length) {
    children.push(createSectionHeading("Projects"))

    resume.projects.forEach((project) => {
      children.push(
        new Paragraph({
          spacing: {
            after: 70
          },
          children: [
            new TextRun({
              bold: true,
              size: 24,
              text: project.name
            }),
            new TextRun({
              size: 22,
              text: project.subtitle ? ` | ${project.subtitle}` : ""
            })
          ]
        })
      )

      if (project.dateRange) {
        children.push(
          new Paragraph({
            spacing: {
              after: 70
            },
            children: [
              new TextRun({
                italics: true,
                size: 20,
                text: project.dateRange
              })
            ]
          })
        )
      }

      project.bullets.forEach((bullet) => {
        children.push(createBullet(bullet))
      })
    })
  }

  if (resume.education?.length) {
    children.push(createSectionHeading("Education"))

    resume.education.forEach((entry) => {
      children.push(
        new Paragraph({
          spacing: {
            after: 70
          },
          children: [
            new TextRun({
              bold: true,
              size: 24,
              text: entry.institution
            }),
            new TextRun({
              size: 22,
              text: entry.degree ? ` | ${entry.degree}` : ""
            })
          ]
        })
      )

      const educationMeta = joinInline([entry.location, entry.dateRange])

      if (educationMeta) {
        children.push(
          new Paragraph({
            spacing: {
              after: 70
            },
            children: [
              new TextRun({
                italics: true,
                size: 20,
                text: educationMeta
              })
            ]
          })
        )
      }

      entry.details?.forEach((detail) => {
        children.push(createBullet(detail))
      })
    })
  }

  if (resume.certifications?.length) {
    children.push(createSectionHeading("Certifications"))
    resume.certifications.forEach((item) => {
      children.push(createBullet(item))
    })
  }

  resume.additionalSections?.forEach((section) => {
    children.push(createSectionHeading(section.title))
    section.items.forEach((item) => {
      children.push(createBullet(item))
    })
  })

  const document = new Document({
    sections: [
      {
        children,
        properties: {}
      }
    ]
  })

  return Packer.toBlob(document)
}

export const downloadResumeDocx = async (
  resume: StructuredResumeDocument,
  companyName?: string
) => {
  const blob = await buildResumeDocx(resume)
  const url = URL.createObjectURL(blob)
  const baseName = sanitizeFilename(resume.fullName || "rewritten-resume")
  const companySlug = sanitizeFilename(companyName || "tailored")
  const filename = `${baseName}-${companySlug}-resume.docx`

  try {
    if (chrome.downloads?.download) {
      await chrome.downloads.download({
        filename,
        saveAs: true,
        url
      })
    } else {
      const anchor = document.createElement("a")
      anchor.href = url
      anchor.download = filename
      anchor.click()
    }
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }

  return filename
}
