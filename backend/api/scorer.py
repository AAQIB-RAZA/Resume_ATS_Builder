import re
import json

class CVScorer:
    def __init__(self):
        # Common stop words to exclude from keyword analysis
        self.stop_words = set([
            "a", "an", "the", "and", "or", "but", "if", "then", "else", "when", 
            "at", "by", "for", "with", "about", "against", "between", "into", 
            "through", "during", "before", "after", "above", "below", "to", 
            "from", "up", "down", "in", "out", "on", "off", "over", "under", 
            "again", "further", "then", "once", "here", "there", "when", 
            "where", "why", "how", "all", "any", "both", "each", "few", 
            "more", "most", "other", "some", "such", "no", "nor", "not", 
            "only", "own", "same", "so", "than", "too", "very", "s", "t", 
            "can", "will", "just", "don", "should", "now", "i", "me", "my", 
            "myself", "we", "our", "ours", "ourselves", "you", "your", 
            "yours", "yourself", "yourselves", "he", "him", "his", "himself", 
            "she", "her", "hers", "herself", "it", "its", "itself", "they", 
            "them", "their", "theirs", "themselves"
        ])

    def _extract_keywords(self, text):
        """Extract unique keywords from text, excluding stop words."""
        words = re.findall(r'\b\w+\b', text.lower())
        return set(word for word in words if word not in self.stop_words and len(word) > 2)

    def _extract_text(self, item):
        """Recursively extract text from lists, dicts, and other types."""
        if isinstance(item, str):
            return item
        if isinstance(item, list):
            return " ".join(self._extract_text(i) for i in item)
        if isinstance(item, dict):
            return " ".join(self._extract_text(v) for v in item.values())
        if item is None:
            return ""
        return str(item)

    def _flatten_cv_data(self, cv_data):
        """Convert nested CV JSON into a single searchable string."""
        text_parts = []
        
        # Define fields to extract
        fields_to_extract = [
            'name', 'title', 'position', 'summary', 
            'contactInformation', 'address'
        ]
        
        for field in fields_to_extract:
            val = cv_data.get(field)
            if val:
                text_parts.append(self._extract_text(val))
        
        # Handle complex arrays
        for exp in cv_data.get('workExperience', []):
            text_parts.append(self._extract_text(exp))
            
        for edu in cv_data.get('education', []):
            text_parts.append(self._extract_text(edu))
            
        for skill in cv_data.get('skills', []):
            text_parts.append(self._extract_text(skill))
            
        for cert in cv_data.get('courses', []):
            text_parts.append(self._extract_text(cert))
            
        return " ".join(text_parts).lower()

    def calculate_score(self, cv_data_json, job_description):
        """Calculate ATS score based on keywords, sections, and formatting."""
        if isinstance(cv_data_json, str):
            cv_data = json.loads(cv_data_json)
        else:
            cv_data = cv_data_json

        cv_text = self._flatten_cv_data(cv_data)
        jd_keywords = self._extract_keywords(job_description)
        cv_keywords = self._extract_keywords(cv_text)

        # 1. Keyword Match (60%)
        match_count = 0
        found_keywords = []
        missing_keywords = []
        
        # We prioritize top keywords from JD (simple frequency would be better, but set is a good start)
        for kw in jd_keywords:
            if kw in cv_keywords:
                match_count += 1
                found_keywords.append(kw)
            else:
                missing_keywords.append(kw)
        
        keyword_score = (match_count / len(jd_keywords)) * 100 if jd_keywords else 100
        
        # 2. Section Completeness (20%)
        sections = ['workExperience', 'education', 'skills', 'summary']
        present_sections = [s for s in sections if cv_data.get(s)]
        section_score = (len(present_sections) / len(sections)) * 100
        
        # 3. Contact Info (10%)
        contact_score = 0
        if cv_data.get('email'): contact_score += 50
        if cv_data.get('phone'): contact_score += 50
        
        # 4. Content Depth (10%)
        # Check if work descriptions are substantial
        depth_score = 0
        total_desc_len = sum(len(exp.get('description', '')) for exp in cv_data.get('workExperience', []))
        if total_desc_len > 100: depth_score = 50
        if total_desc_len > 300: depth_score = 100
        
        # Final weighted score
        final_score = (
            (keyword_score * 0.6) + 
            (section_score * 0.2) + 
            (contact_score * 0.1) + 
            (depth_score * 0.1)
        )

        return {
            "score": round(final_score),
            "breakdown": {
                "keyword_match": round(keyword_score),
                "sections": round(section_score),
                "contact": round(contact_score),
                "depth": round(depth_score)
            },
            "missing_keywords": sorted(missing_keywords)[:15],  # Top 15 missing
            "present_sections": present_sections,
            "missing_sections": [s for s in sections if s not in present_sections],
            "tips": self._generate_tips(final_score, missing_sections= [s for s in sections if s not in present_sections])
        }

    def _generate_tips(self, score, missing_sections):
        tips = []
        if score < 70:
            tips.append("Your score is below 70%. Try adding more keywords from the job description.")
        if missing_sections:
            tips.append(f"Complete these missing sections: {', '.join(missing_sections)}.")
        if score > 85:
            tips.append("Excellent! Your resume is highly optimized for this role.")
        else:
            tips.append("Use bullet points for work experience to make it easier for ATS systems to parse.")
        return tips
