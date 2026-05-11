'use client';
import { useEffect, useState } from "react";
import { cvGetAction } from "@/actions/cvs";
import { ResumePreview } from "@/components/cv-builder/reviewer/resume-preview";
import useAppContext from "@/hooks/useAppContext";
import PdfSave from "@/lib/pdf-save";
import ScanModal from "@/components/cv-builder/utils/scan-modal";
import { FaShieldAlt } from "react-icons/fa";

export default function CvReadOnlyView({ id }) {
    const { resumeData, setResumeData } = useAppContext();
    const [loading, setLoading] = useState(!resumeData || resumeData.id !== Number(id));
    const [isScanModalOpen, setIsScanModalOpen] = useState(false);

    useEffect(() => {
        if (resumeData && resumeData.id === Number(id)) return;
        (async () => {
            setLoading(true);
            const res = await cvGetAction(id);
            if (res.success) setResumeData(res.cv);
            setLoading(false);
        })();
    }, [id]);

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-primaryBlack" />
        </div>
    );

    if (!resumeData) return (
        <div className="flex items-center justify-center min-h-screen">
            <span className="text-lg font-semibold">Resume not found.</span>
        </div>
    );

    return (
        <div className="min-h-screen bg-homeBackgroundColor flex flex-col items-center py-10 px-4">
            {/* Top bar */}
            <div className="w-full max-w-[850px] flex items-center justify-between mb-6">
                <a
                    href="/dashboard"
                    className="text-sm font-bold uppercase text-gray-500 hover:text-primaryBlack transition-colors"
                >
                    ← Back to Dashboard
                </a>
                <div className="flex gap-3">
                    <button
                        onClick={() => setIsScanModalOpen(true)}
                        className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-bold uppercase px-6 py-2 rounded-full shadow-lg shadow-blue-200 hover:opacity-90 transition-all"
                    >
                        <FaShieldAlt />
                        Scan ATS Score
                    </button>
                    <button
                        onClick={() => PdfSave({ printDivId: "resumePages" })}
                        className="bg-primaryBlack text-white text-sm font-bold uppercase px-6 py-2 rounded-full hover:opacity-80 transition-opacity"
                    >
                        Download PDF
                    </button>
                </div>
            </div>

            {/* Full-size resume preview — no editing, no sidebars */}
            <div
                className="bg-white shadow-2xl rounded-md overflow-hidden"
                style={{ width: "210mm" }}
            >
                <div id="resumePages">
                    <ResumePreview data={resumeData} isListItemPreview={true} />
                </div>
            </div>

            <ScanModal cvId={id} isModalOpen={isScanModalOpen} setIsModalOpen={setIsScanModalOpen} />
        </div>
    );
}
