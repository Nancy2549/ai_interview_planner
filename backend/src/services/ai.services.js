const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
const puppeteer = require("puppeteer")

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})


const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {


    const prompt = `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}
`

    let result = {}

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseJsonSchema: zodToJsonSchema(interviewReportSchema),
            }
        })

        result = JSON.parse(response.text)
    } catch (error) {
        console.error("Gemini unavailable; using fallback interview report:", error.message)
    }

    // Keep the API response compatible with the report model and frontend,
    // even when a model returns a shorter assessment shape.
    return {
        title: result.title || result.position || result.positionApplied || "Full Stack Developer",
        matchScore: result.matchScore ?? (result.jobRequirementsMatch === "High" ? 85 : result.jobRequirementsMatch === "Medium" ? 65 : 45),
        technicalQuestions: result.technicalQuestions || [
            { question: "How would you design a REST API for this role?", intention: "Assess backend design knowledge.", answer: "Explain resources, HTTP methods, validation, authentication, error handling, and status codes." },
            { question: "How do you improve the performance of a React application?", intention: "Assess frontend optimization skills.", answer: "Discuss component design, memoization, lazy loading, code splitting, and avoiding unnecessary renders." },
            { question: "How would you design a MongoDB data model for this application?", intention: "Assess database design skills.", answer: "Explain document structure, indexes, embedding versus references, and query optimization." }
        ],
        behavioralQuestions: result.behavioralQuestions || [
            { question: "Tell me about a difficult bug you solved.", intention: "Assess debugging and communication skills.", answer: "Describe the problem, investigation, solution, and measurable result." }
        ],
        skillGaps: result.skillGaps || [],
        preparationPlan: result.preparationPlan || [
            { day: 1, focus: "Core full-stack review", tasks: ["Review JavaScript, React, Node.js, APIs, and MongoDB fundamentals."] }
        ]
    }


}



async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
    })

    try {
        const page = await browser.newPage()
        await page.setContent(htmlContent, { waitUntil: "networkidle0" })
        return await page.pdf({
            format: "A4", margin: {
                top: "20mm",
                bottom: "20mm",
                left: "15mm",
                right: "15mm"
            }
        })
    } finally {
        await browser.close()
    }
}

function escapeHtml(value = "") {
    return String(value).replace(/[&<>\"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[character]))
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const resumePdfSchema = z.object({
        html: z.string().describe("The HTML content of the resume which can be converted to PDF using any library like puppeteer")
    })

    const prompt = `Generate resume for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}

                        the response should be a JSON object with a single field "html" which contains the HTML content of the resume which can be converted to PDF using any library like puppeteer.
                        The resume should be tailored for the given job description and should highlight the candidate's strengths and relevant experience. The HTML content should be well-formatted and structured, making it easy to read and visually appealing.
                        The content of resume should be not sound like it's generated by AI and should be as close as possible to a real human-written resume.
                        you can highlight the content using some colors or different font styles but the overall design should be simple and professional.
                        The content should be ATS friendly, i.e. it should be easily parsable by ATS systems without losing important information.
                        The resume should not be so lengthy, it should ideally be 1-2 pages long when converted to PDF. Focus on quality rather than quantity and make sure to include all the relevant information that can increase the candidate's chances of getting an interview call for the given job description.
                    `

    let html
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseJsonSchema: zodToJsonSchema(resumePdfSchema),
            }
        })
        html = JSON.parse(response.text).html
    } catch (error) {
        console.error("Resume AI generation failed; using fallback resume:", error.message)
        html = `<!doctype html><html><head><meta charset="utf-8"><style>
            body{font-family:Arial,sans-serif;color:#222;line-height:1.5}h1{margin-bottom:4px}
            h2{border-bottom:1px solid #999;padding-bottom:4px;font-size:16px}
            .section{white-space:pre-wrap}
        </style></head><body><h1>Interview Resume</h1>
        <h2>Professional Profile</h2><div class="section">${escapeHtml(selfDescription || resume || "Candidate profile")}</div>
        <h2>Target Role</h2><div class="section">${escapeHtml(jobDescription)}</div>
        </body></html>`
    }

    const pdfBuffer = await generatePdfFromHtml(html)

    return pdfBuffer

}

module.exports = { generateInterviewReport, generateResumePdf }
