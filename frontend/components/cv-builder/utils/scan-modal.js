import React, { useState, useRef } from 'react';
import { cvScanAction, cvExtractPdfTextAction } from "@/actions/cvs";
import ScoreDisplay from "./score-display";
import { FaFilePdf, FaTimesCircle } from "react-icons/fa";

export default function ScanModal({ cvId, isModalOpen, setIsModalOpen }) {
    const [jdText, setJdText] = useState("");
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState(null);
    const [pdfFileName, setPdfFileName] = useState("");
    const [pdfLoading, setPdfLoading] = useState(false);
    const fileInputRef = useRef(null);

    const handlePdfUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';
        setPdfLoading(true);
        const formData = new FormData();
        formData.append('pdf', file);
        const res = await cvExtractPdfTextAction(formData);
        if (res.success && res.text) {
            setJdText(res.text);
            setPdfFileName(file.name);
        } else {
            alert(res.message || 'Failed to extract text from PDF.');
        }
        setPdfLoading(false);
    };

    const handleScan = async () => {
        if (!jdText.trim()) {
            alert("Please paste or upload a job description first.");
            return;
        }
        setLoading(true);
        const response = await cvScanAction(cvId, jdText);
        if (response.success && !response.results.error) {
            setResults(response.results);
        } else {
            alert(response.results?.error || response.message || "Scanning failed. Please ensure your resume is saved and contains text.");
        }
        setLoading(false);
    };

    const handleClose = () => {
        setIsModalOpen(false);
        setResults(null);
        setJdText("");
        setPdfFileName("");
    };

    if (!isModalOpen) return null;

    return (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-3xl bg-homeBackgroundColor rounded-3xl shadow-2xl overflow-hidden border border-white/20">
                <div className="bg-white p-6 md:p-8">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-black text-primaryBlack uppercase tracking-tighter">
                            ATS Smart Scan
                        </h2>
                        <button onClick={handleClose} className="text-gray-400 hover:text-primaryBlack transition-colors">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {!results ? (
                        <div className="space-y-4">
                            {/* Label row with upload button */}
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-bold text-gray-700 uppercase">
                                    Job Description
                                </label>
                                <div className="flex items-center gap-2">
                                    {pdfFileName && (
                                        <span className="flex items-center gap-1 text-xs text-green-600 font-semibold bg-green-50 px-3 py-1 rounded-full border border-green-200">
                                            <FaFilePdf />
                                            {pdfFileName}
                                            <button onClick={() => { setJdText(""); setPdfFileName(""); }} className="ml-1 text-gray-400 hover:text-red-500">
                                                <FaTimesCircle />
                                            </button>
                                        </span>
                                    )}
                                    <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handlePdfUpload} />
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={pdfLoading}
                                        className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase px-4 py-2 rounded-full transition-all disabled:opacity-50"
                                    >
                                        <FaFilePdf />
                                        {pdfLoading ? 'Reading...' : 'Upload JD PDF'}
                                    </button>
                                </div>
                            </div>

                            <textarea
                                className="w-full h-56 p-4 rounded-2xl border-2 border-gray-100 bg-gray-50 text-primaryBlack focus:border-pink-500 focus:ring-0 transition-all outline-none resize-none placeholder:text-gray-300"
                                placeholder="Paste the job description here, or upload a PDF above..."
                                value={jdText}
                                onChange={(e) => { setJdText(e.target.value); setPdfFileName(""); }}
                            />

                            <div className="flex justify-end gap-3 pt-2">
                                <button onClick={handleClose} className="px-8 py-3 rounded-full font-bold text-gray-500 hover:bg-gray-100 transition-colors">
                                    Cancel
                                </button>
                                <button
                                    onClick={handleScan}
                                    disabled={loading}
                                    className="px-10 py-3 rounded-full font-black text-white bg-gradientPinkRed shadow-lg shadow-pink-200 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                                >
                                    {loading ? "Analyzing..." : "Analyze Match"}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <ScoreDisplay results={results} />
                            <div className="mt-8 flex justify-center">
                                <button
                                    onClick={() => setResults(null)}
                                    className="px-8 py-3 rounded-full font-bold text-pink-500 border-2 border-pink-500 hover:bg-pink-50 transition-colors"
                                >
                                    Scan Another JD
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-gray-50 px-8 py-4 text-center">
                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">
                        Powered by ATS Cracker Internal Scoring Engine v1.0
                    </p>
                </div>
            </div>
        </div>
    );
}
