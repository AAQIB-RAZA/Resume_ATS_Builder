import re
import json
import PyPDF2


def extract_text_from_pdf(file) -> str:
    reader = PyPDF2.PdfReader(file)
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def _find(pattern, text, default=""):
    m = re.search(pattern, text, re.IGNORECASE)
    return m.group(1).strip() if m else default


def _extract_email(text):
    m = re.search(r'[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}', text)
    return m.group(0) if m else ""


def _extract_phone(text):
    m = re.search(r'(\+?[\d\s\-().]{7,20})', text)
    return m.group(1).strip() if m else ""


def _extract_linkedin(text):
    m = re.search(r'(https?://(?:www\.)?linkedin\.com/in/[\w\-]+)', text, re.IGNORECASE)
    return m.group(1) if m else ""


def _extract_github(text):
    m = re.search(r'(https?://(?:www\.)?github\.com/[\w\-]+)', text, re.IGNORECASE)
    return m.group(1) if m else ""


def _split_sections(text):
    """
    Split raw PDF text into named sections using common resume headings.
    Returns a dict of { section_name_lower: section_text }
    """
    headings = [
        "summary", "objective", "profile",
        "experience", "work experience", "employment",
        "education",
        "skills", "technical skills",
        "certifications", "courses", "certificates",
        "languages",
        "projects",
        "achievements", "awards",
    ]
    pattern = r'(?im)^(' + '|'.join(re.escape(h) for h in headings) + r')\s*[:\-]?\s*$'
    parts = re.split(pattern, text)

    sections = {"_header": parts[0]}
    i = 1
    while i < len(parts) - 1:
        key = parts[i].lower().strip()
        content = parts[i + 1]
        sections[key] = content
        i += 2
    return sections


def _parse_summary(sections):
    for key in ("summary", "objective", "profile"):
        if key in sections:
            text = sections[key].strip()
            if text:
                return [{"text": text, "isShownInPreview": True}]
    return []


def _parse_work_experience(sections):
    content = ""
    for key in ("experience", "work experience", "employment"):
        if key in sections:
            content = sections[key]
            break
    if not content.strip():
        return []

    entries = []
    # Split on lines that look like a job title / company (capitalised, short)
    blocks = re.split(r'\n(?=[A-Z][^\n]{0,60}\n)', content)
    for block in blocks:
        block = block.strip()
        if not block:
            continue
        lines = [l.strip() for l in block.splitlines() if l.strip()]
        company = lines[0] if lines else ""
        position = lines[1] if len(lines) > 1 else ""
        # Try to pull a date range from the block
        date_match = re.search(
            r'(\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4})[^\n–\-]*)'
            r'[\s–\-]+(\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4}|Present|Current)[^\n]*)',
            block, re.IGNORECASE
        )
        start = date_match.group(1).strip() if date_match else ""
        end = date_match.group(2).strip() if date_match else ""
        description = "\n".join(lines[2:]) if len(lines) > 2 else ""
        achievements = [
            {"text": l.lstrip("-•* "), "isShownInPreview": True}
            for l in description.splitlines() if l.strip()
        ]
        entries.append({
            "company": company,
            "position": position,
            "startYear": start,
            "endYear": end,
            "workType": "",
            "location": "",
            "technologies": [],
            "achievements": achievements,
            "isShownInPreview": True,
        })
    return entries


def _parse_education(sections):
    content = sections.get("education", "").strip()
    if not content:
        return []

    entries = []
    blocks = re.split(r'\n{2,}', content)
    for block in blocks:
        block = block.strip()
        if not block:
            continue
        lines = [l.strip() for l in block.splitlines() if l.strip()]
        degree = lines[0] if lines else ""
        school = lines[1] if len(lines) > 1 else ""
        date_match = re.search(r'(\d{4})\s*[-–]\s*(\d{4}|Present|Current)', block, re.IGNORECASE)
        start = date_match.group(1) if date_match else ""
        end = date_match.group(2) if date_match else ""
        entries.append({
            "degree": degree,
            "school": school,
            "startYear": start,
            "endYear": end,
            "notes": "",
            "isShownInPreview": True,
        })
    return entries


def _parse_skills(sections):
    content = ""
    for key in ("skills", "technical skills"):
        if key in sections:
            content = sections[key]
            break
    if not content.strip():
        return []

    skill_items = re.split(r'[,\n•\-|]', content)
    skill_items = [s.strip() for s in skill_items if s.strip()]
    return [{
        "title": "Skills",
        "skills": [{"text": s, "isShownInPreview": True} for s in skill_items],
        "isShownInPreview": True,
    }]


def _parse_languages(sections):
    content = sections.get("languages", "").strip()
    if not content:
        return []
    items = re.split(r'[,\n•\-]', content)
    result = []
    for item in items:
        item = item.strip()
        if item:
            # Try to detect level e.g. "English - Fluent"
            parts = re.split(r'[-–:]', item, maxsplit=1)
            result.append({
                "title": parts[0].strip(),
                "level": parts[1].strip() if len(parts) > 1 else "",
                "isShownInPreview": True,
            })
    return result


def _parse_courses(sections):
    content = ""
    for key in ("certifications", "courses", "certificates"):
        if key in sections:
            content = sections[key]
            break
    if not content.strip():
        return []

    entries = []
    blocks = re.split(r'\n{2,}', content)
    for block in blocks:
        block = block.strip()
        if not block:
            continue
        lines = [l.strip() for l in block.splitlines() if l.strip()]
        entries.append({
            "name": lines[0] if lines else "",
            "school": lines[1] if len(lines) > 1 else "",
            "startYear": "",
            "endYear": "",
            "link": "",
            "notes": [{"text": l, "isShownInPreview": True} for l in lines[2:]],
            "isShownInPreview": True,
        })
    return entries


def parse_pdf_to_cv(file) -> dict:
    """Main entry point: parse a PDF file object into the app's CV JSON schema."""
    text = extract_text_from_pdf(file)
    sections = _split_sections(text)
    header = sections.get("_header", "")

    # Extract top-level fields from the header block
    lines = [l.strip() for l in header.splitlines() if l.strip()]
    name = lines[0] if lines else ""
    position = lines[1] if len(lines) > 1 else ""

    email = _extract_email(text)
    phone = _extract_phone(text)
    linkedin_url = _extract_linkedin(text)
    github_url = _extract_github(text)

    social_media = []
    if linkedin_url:
        social_media.append({
            "socialMedia": "LinkedIn",
            "link": linkedin_url,
            "displayName": linkedin_url.replace("https://www.", "").replace("https://", ""),
        })
    if github_url:
        social_media.append({
            "socialMedia": "Github",
            "link": github_url,
            "displayName": github_url.replace("https://www.", "").replace("https://", ""),
        })

    return {
        "name": name,
        "position": position,
        "contactInformation": phone,
        "email": email,
        "address": "",
        "socialMedia": social_media,
        "summary": _parse_summary(sections),
        "workExperience": _parse_work_experience(sections),
        "educations": _parse_education(sections),
        "courses": _parse_courses(sections),
        "skills": _parse_skills(sections),
        "languages": _parse_languages(sections),
        "titles": {
            "profile": "PROFILE",
            "experience": "EXPERIENCE",
            "education": "EDUCATION",
            "skills": "SKILLS",
            "languages": "LANGUAGES",
            "certification": "CERTIFICATION",
        },
        "order": [
            "contactInformation",
            "profile",
            "workExperience",
            "education",
            "courses",
            "skills",
            "languages",
        ],
    }
