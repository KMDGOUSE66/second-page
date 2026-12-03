from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR


OUT = r"C:\Users\K MOHAMMED GOUSE\Desktop\second page\VoxNote_Seminar_Presentation.pptx"
FOUNDER = r"C:\Users\K MOHAMMED GOUSE\Desktop\second page\assets\founder.jpeg"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

NAVY = RGBColor(17, 20, 43)
INK = RGBColor(35, 39, 74)
CYAN = RGBColor(83, 205, 198)
CORAL = RGBColor(255, 139, 107)
WHITE = RGBColor(248, 249, 252)
LIGHT = RGBColor(238, 241, 248)
MID = RGBColor(150, 156, 184)
GREEN = RGBColor(74, 190, 139)


def add_box(slide, x, y, w, h, fill, radius=True, line=None):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
        Inches(x), Inches(y), Inches(w), Inches(h)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    shape.line.color.rgb = line or fill
    return shape


def add_text(slide, text, x, y, w, h, size=20, color=INK, bold=False,
             font="Aptos", align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.vertical_anchor = valign
    p = tf.paragraphs[0]
    p.text = text
    p.alignment = align
    r = p.runs[0]
    r.font.name = font
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = color
    return box


def add_rich_text(slide, runs, x, y, w, h, size=20, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    for text, color, bold in runs:
        r = p.add_run()
        r.text = text
        r.font.name = "Aptos"
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color
    return box


def add_header(slide, kicker, title, number):
    add_text(slide, kicker.upper(), 0.72, 0.42, 7.8, 0.28, 10, CYAN, True)
    add_text(slide, title, 0.72, 0.82, 11.6, 0.75, 28, NAVY, True)
    add_text(slide, f"{number:02}", 12.05, 0.48, 0.58, 0.38, 10, MID, True,
             align=PP_ALIGN.RIGHT)


def add_footer(slide):
    add_text(slide, "VOXNOTE BY GOUSE", 0.72, 7.12, 3.0, 0.18, 8, MID, True)
    add_text(slide, "Lecture Transcription Assistant", 9.1, 7.12, 3.5, 0.18,
             8, MID, False, align=PP_ALIGN.RIGHT)


def blank_slide():
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    bg = slide.background.fill
    bg.solid()
    bg.fore_color.rgb = WHITE
    return slide


# 1 — Title
slide = blank_slide()
bg = slide.background.fill
bg.fore_color.rgb = NAVY
add_box(slide, 9.18, -0.25, 4.45, 8.0, INK, False)
add_box(slide, 10.3, 0.62, 2.45, 2.45, CYAN, True)
add_text(slide, "VN", 10.3, 1.0, 2.45, 1.2, 54, NAVY, True,
         align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
add_text(slide, "CLASS SEMINAR", 0.78, 0.72, 3.2, 0.3, 11, CYAN, True)
add_text(slide, "VoxNote", 0.78, 1.55, 7.8, 1.05, 52, WHITE, True)
add_text(slide, "Voice-to-Notes Lecture Transcriber", 0.78, 2.72, 7.8, 0.55,
         24, WHITE, False)
add_box(slide, 0.78, 3.58, 1.05, 0.08, CORAL, False)
add_text(slide, "A web-based solution for accessible, efficient and editable lecture notes",
         0.78, 3.96, 7.45, 1.0, 19, RGBColor(204, 209, 229), False)
add_text(slide, "Presented by KMDGOUSE", 0.78, 6.15, 4.6, 0.35, 14, WHITE, True)
add_text(slide, "2026", 0.78, 6.58, 1.2, 0.25, 10, MID, True)

try:
    slide.shapes.add_picture(FOUNDER, Inches(10.15), Inches(4.05),
                             width=Inches(2.75), height=Inches(2.75))
except Exception:
    pass

# 2 — Problem
slide = blank_slide()
add_header(slide, "01  /  The challenge", "Why lecture note-taking needs help", 2)
cards = [
    ("01", "Lost focus", "Students divide attention between listening and typing."),
    ("02", "Incomplete notes", "Fast speech and unfamiliar terms are difficult to capture."),
    ("03", "Limited review", "Handwritten or delayed notes are harder to organize."),
]
for i, (num, title, desc) in enumerate(cards):
    x = 0.72 + i * 4.18
    add_box(slide, x, 1.95, 3.72, 3.25, LIGHT, True)
    add_text(slide, num, x + 0.28, 2.22, 0.65, 0.42, 13, CORAL, True)
    add_text(slide, title, x + 0.28, 2.78, 3.05, 0.45, 21, NAVY, True)
    add_text(slide, desc, x + 0.28, 3.48, 3.05, 1.15, 16, INK, False)
add_box(slide, 0.72, 5.62, 12.02, 0.82, NAVY, True)
add_text(slide, "Core idea", 1.02, 5.84, 1.25, 0.28, 12, CYAN, True)
add_text(slide, "Convert spoken words into a live, editable transcript—without interrupting the learning flow.",
         2.25, 5.77, 10.1, 0.42, 17, WHITE, True)
add_footer(slide)

# 3 — Solution
slide = blank_slide()
add_header(slide, "02  /  The solution", "VoxNote turns speech into useful notes", 3)
add_box(slide, 0.72, 1.75, 7.55, 4.72, NAVY, True)
add_text(slide, "Listen", 1.08, 2.18, 1.7, 0.42, 18, CYAN, True)
add_text(slide, "→", 2.45, 2.05, 0.55, 0.65, 30, MID, False,
         align=PP_ALIGN.CENTER)
add_text(slide, "Transcribe", 3.05, 2.18, 1.85, 0.42, 18, WHITE, True)
add_text(slide, "→", 4.83, 2.05, 0.55, 0.65, 30, MID, False,
         align=PP_ALIGN.CENTER)
add_text(slide, "Edit", 5.50, 2.18, 1.15, 0.42, 18, CORAL, True)

add_box(slide, 1.08, 3.10, 2.1, 2.45, RGBColor(31,35,72), True)
add_text(slide, "MICROPHONE", 1.34, 3.42, 1.58, 0.26, 9, MID, True)
add_text(slide, "●", 1.34, 3.90, 0.55, 0.55, 34, CORAL, True)
add_text(slide, "Live capture", 1.34, 4.76, 1.58, 0.32, 15, WHITE, True)

add_box(slide, 3.46, 3.10, 2.1, 2.45, RGBColor(31,35,72), True)
add_text(slide, "TRANSCRIPT", 3.72, 3.42, 1.58, 0.26, 9, MID, True)
add_text(slide, "A a  |  123", 3.72, 3.88, 1.58, 0.40, 18, CYAN, True)
add_text(slide, "Real-time text", 3.72, 4.76, 1.58, 0.32, 15, WHITE, True)

add_box(slide, 5.84, 3.10, 2.1, 2.45, RGBColor(31,35,72), True)
add_text(slide, "OUTPUT", 6.10, 3.42, 1.58, 0.26, 9, MID, True)
add_text(slide, "PDF  ▣", 6.10, 3.88, 1.58, 0.40, 18, GREEN, True)
add_text(slide, "Save & share", 6.10, 4.76, 1.58, 0.32, 15, WHITE, True)

add_text(slide, "Three simple goals", 8.72, 1.92, 3.72, 0.45, 20, NAVY, True)
goals = [("01", "Stay present", "Listen instead of typing."),
         ("02", "Keep key ideas", "Edit and organize in real time."),
         ("03", "Reuse content", "Copy, export or publish.")]
for i, (num, title, desc) in enumerate(goals):
    y = 2.58 + i * 1.08
    add_text(slide, num, 8.72, y, 0.55, 0.32, 11, CORAL, True)
    add_text(slide, title, 9.35, y - 0.02, 2.85, 0.32, 17, NAVY, True)
    add_text(slide, desc, 9.35, y + 0.35, 3.05, 0.38, 13, INK, False)
add_footer(slide)

# 4 — Architecture
slide = blank_slide()
add_header(slide, "03  /  System architecture", "How VoxNote is structured", 4)
nodes = [
    (0.72, "Browser UI", ["HTML", "CSS", "JavaScript"]),
    (3.55, "Speech Engine", ["Web Speech API", "Language selection"]),
    (6.38, "VoxNote App", ["Transcript editor", "Timer + controls"]),
    (9.21, "Data & Sharing", ["Supabase", "Community Stories"]),
]
for i, (x, title, items) in enumerate(nodes):
    color = NAVY if i % 2 == 0 else INK
    add_box(slide, x, 2.05, 2.38, 2.65, color, True)
    add_text(slide, title, x + 0.22, 2.38, 1.94, 0.55, 17, WHITE, True)
    add_text(slide, "\n".join(items), x + 0.22, 3.20, 1.94, 1.05, 13,
             RGBColor(210,214,232), False)
    if i < len(nodes) - 1:
        add_text(slide, "→", x + 2.48, 2.95, 0.42, 0.55, 25, CYAN, True,
                 align=PP_ALIGN.CENTER)

add_box(slide, 0.72, 5.28, 10.87, 1.05, LIGHT, True)
add_text(slide, "Supporting output", 1.02, 5.55, 1.65, 0.30, 13, CORAL, True)
add_text(slide, "Copy  •  Save as PDF  •  Edit  •  Clear  •  Publish story",
         2.72, 5.50, 8.45, 0.38, 16, NAVY, True)
add_footer(slide)

# 5 — Features
slide = blank_slide()
add_header(slide, "04  /  Core features", "Designed for a complete study workflow", 5)
features = [
    ("1", "Live transcription", "Continuous speech recognition with interim results."),
    ("2", "Recording controls", "Start, pause, resume, stop and record again."),
    ("3", "Editable workspace", "Correct wording and organize ideas instantly."),
    ("4", "Multilingual input", "English, Telugu and Hindi recognition options."),
    ("5", "Export options", "Copy text or open the browser print dialog for PDF."),
    ("6", "Community stories", "Publish, like, comment and share uploaded images."),
]
for i, (num, title, desc) in enumerate(features):
    col = i % 2
    row = i // 2
    x = 0.72 + col * 6.12
    y = 1.78 + row * 1.58
    add_box(slide, x, y, 5.55, 1.24, LIGHT, True)
    add_box(slide, x + 0.20, y + 0.24, 0.58, 0.58, CYAN if i != 5 else CORAL, True)
    add_text(slide, num, x + 0.20, y + 0.31, 0.58, 0.35, 13, NAVY, True,
             align=PP_ALIGN.CENTER)
    add_text(slide, title, x + 0.98, y + 0.22, 3.98, 0.34, 16, NAVY, True)
    add_text(slide, desc, x + 0.98, y + 0.62, 4.25, 0.42, 12, INK, False)
add_footer(slide)

# 6 — User journey
slide = blank_slide()
add_header(slide, "05  /  User journey", "A lecture becomes a saved note in five steps", 6)
steps = [
    ("01", "Sign in", "Create or access an account."),
    ("02", "Choose language", "Select the lecture language."),
    ("03", "Record", "Allow microphone access."),
    ("04", "Review", "Edit the live transcript."),
    ("05", "Save or share", "Copy, export PDF or publish."),
]
line_y = 3.32
line = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(1.18), Inches(line_y),
                                  Inches(12.10), Inches(line_y))
line.line.color.rgb = MID
line.line.width = Pt(2)
for i, (num, title, desc) in enumerate(steps):
    x = 0.92 + i * 2.42
    add_box(slide, x, 2.88, 0.88, 0.88, CYAN if i < 4 else CORAL, True)
    add_text(slide, num, x, 3.07, 0.88, 0.28, 12, NAVY, True,
             align=PP_ALIGN.CENTER)
    add_text(slide, title, x - 0.30, 4.12, 1.48, 0.42, 16, NAVY, True,
             align=PP_ALIGN.CENTER)
    add_text(slide, desc, x - 0.55, 4.72, 1.98, 0.68, 12, INK, False,
             align=PP_ALIGN.CENTER)
add_box(slide, 0.72, 5.82, 12.02, 0.60, NAVY, True)
add_text(slide, "Browser requirement: Chrome or Edge, microphone permission and a secure/localhost connection.",
         1.02, 6.02, 11.38, 0.25, 13, WHITE, True, align=PP_ALIGN.CENTER)
add_footer(slide)

# 7 — Technology
slide = blank_slide()
add_header(slide, "06  /  Implementation", "Technology choices and responsibilities", 7)
stack = [
    ("FRONTEND", "HTML + CSS", "Responsive interface and visual system"),
    ("BEHAVIOR", "JavaScript", "Recording, editing and session logic"),
    ("VOICE", "Web Speech API", "Browser-based speech recognition"),
    ("BACKEND", "Supabase", "Authentication, data and image storage"),
]
for i, (kicker, title, desc) in enumerate(stack):
    x = 0.72 + i * 3.06
    add_box(slide, x, 2.00, 2.72, 3.42, LIGHT, True)
    add_text(slide, kicker, x + 0.22, 2.35, 2.28, 0.28, 9, CORAL, True)
    add_text(slide, title, x + 0.22, 2.92, 2.28, 0.62, 18, NAVY, True)
    add_text(slide, desc, x + 0.22, 3.78, 2.28, 0.95, 13, INK, False)
    add_box(slide, x + 0.22, 4.92, 2.28, 0.10,
            CYAN if i % 2 == 0 else CORAL, False)
add_box(slide, 0.72, 5.82, 12.02, 0.62, NAVY, True)
add_text(slide, "Privacy: the browser stores session text locally; configured Supabase services power shared accounts and stories.",
         0.96, 6.02, 11.54, 0.24, 12, WHITE, True, align=PP_ALIGN.CENTER)
add_footer(slide)

# 8 — Live demo
slide = blank_slide()
add_header(slide, "07  /  Live demonstration", "What to show during the seminar", 8)
demo = [
    ("01", "Sign in", "Open the login page and create/sign in to an account."),
    ("02", "Choose language", "Select English (India), Telugu or Hindi."),
    ("03", "Start recording", "Speak a short paragraph and show live text."),
    ("04", "Edit and export", "Correct text, copy notes and save as PDF."),
    ("05", "Share", "Add a note to Stories and show the community feed."),
]
for i, (num, title, desc) in enumerate(demo):
    y = 1.72 + i * 0.96
    add_box(slide, 0.72, y, 7.52, 0.78, LIGHT, True)
    add_text(slide, num, 0.94, y + 0.20, 0.55, 0.28, 11, CORAL, True)
    add_text(slide, title, 1.58, y + 0.17, 1.55, 0.28, 16, NAVY, True)
    add_text(slide, desc, 3.12, y + 0.17, 4.80, 0.38, 13, INK, False)

add_box(slide, 8.68, 1.72, 4.06, 4.38, NAVY, True)
add_text(slide, "DEMO CHECKLIST", 9.02, 2.12, 3.38, 0.30, 11, CYAN, True)
checks = [
    "✓  Microphone permission",
    "✓  Chrome or Edge ready",
    "✓  Supabase configured",
    "✓  Short clear passage",
    "✓  PDF destination selected",
]
for i, item in enumerate(checks):
    add_text(slide, item, 9.02, 2.72 + i * 0.52, 3.38, 0.32, 14,
             WHITE if i != 4 else GREEN, True)
add_footer(slide)

# 9 — Advantages and limitations
slide = blank_slide()
add_header(slide, "08  /  Evaluation", "Advantages and practical limitations", 9)
add_box(slide, 0.72, 1.82, 5.78, 4.72, NAVY, True)
add_text(slide, "ADVANTAGES", 1.05, 2.18, 2.2, 0.32, 12, CYAN, True)
advantages = [
    "Reduces manual note-taking effort",
    "Keeps students engaged during lectures",
    "Provides immediate editable transcripts",
    "Supports multiple recognition languages",
    "Includes export and social sharing",
]
for i, item in enumerate(advantages):
    add_text(slide, f"{i+1:02}", 1.05, 2.78 + i * 0.66, 0.48, 0.28, 11,
             CORAL, True)
    add_text(slide, item, 1.62, 2.72 + i * 0.66, 4.42, 0.38, 15, WHITE, True)

add_box(slide, 6.82, 1.82, 5.92, 4.72, LIGHT, True)
add_text(slide, "LIMITATIONS", 7.15, 2.18, 2.2, 0.32, 12, CORAL, True)
limitations = [
    "Browser and network dependent",
    "Requires microphone permission",
    "Recognition accuracy varies by accent",
    "Session text may be lost when refreshed",
    "No transcription support in every browser",
]
for i, item in enumerate(limitations):
    add_text(slide, f"{i+1:02}", 7.15, 2.78 + i * 0.66, 0.48, 0.28, 11,
             NAVY, True)
    add_text(slide, item, 7.72, 2.72 + i * 0.66, 4.44, 0.38, 15, INK, True)
add_footer(slide)

# 10 — Conclusion
slide = blank_slide()
bg = slide.background.fill
bg.fore_color.rgb = NAVY
add_text(slide, "CONCLUSION", 0.78, 0.72, 2.2, 0.30, 11, CYAN, True)
add_text(slide, "Listen better.\nCreate smarter.", 0.78, 1.48, 7.5, 1.65,
         42, WHITE, True)
add_text(slide, "VoxNote transforms spoken lectures into accessible, editable and reusable study notes.",
         0.78, 3.48, 7.55, 1.05, 20, RGBColor(210,214,232), False)
add_box(slide, 0.78, 5.12, 7.35, 0.82, INK, True)
add_text(slide, "Thank you", 1.10, 5.31, 2.0, 0.38, 20, CORAL, True)
add_text(slide, "Questions?", 5.56, 5.31, 1.95, 0.38, 20, WHITE, True,
         align=PP_ALIGN.RIGHT)

add_box(slide, 9.18, 0.72, 3.18, 5.58, WHITE, True)
add_text(slide, "V N", 9.18, 1.28, 3.18, 0.80, 38, NAVY, True,
         align=PP_ALIGN.CENTER)
add_text(slide, "VoxNote by Gouse", 9.18, 2.28, 3.18, 0.44, 16, NAVY, True,
         align=PP_ALIGN.CENTER)
add_text(slide, "Founder", 9.18, 3.18, 3.18, 0.28, 9, MID, True,
         align=PP_ALIGN.CENTER)
add_text(slide, "KMDGOUSE", 9.18, 3.58, 3.18, 0.40, 17, INK, True,
         align=PP_ALIGN.CENTER)
try:
    slide.shapes.add_picture(FOUNDER, Inches(10.10), Inches(4.32),
                             width=Inches(1.34), height=Inches(1.34))
except Exception:
    pass

prs.save(OUT)
print(OUT)
