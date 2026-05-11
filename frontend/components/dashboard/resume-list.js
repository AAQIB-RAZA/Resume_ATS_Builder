'use client';

import {AddIcon, LoadMoreIcon} from "@/components/svgs/svgs";
import EmptyCvBox from "@/components/dashboard/empty-cv-box";
import useAppContext from "@/hooks/useAppContext";
import {useEffect, useRef, useState} from "react";
import {cvListAction, cvCreateUpdate, cvParsePdfAction, cvDeleteAction} from "@/actions/cvs";
import {showErrorAlert} from "@/lib/alerts";
import Link from "next/link";
import {redirect} from "next/navigation";
import ResumeContainer, {ListContainer, ResumePreview} from "@/components/cv-builder/reviewer/resume-preview";
import {ControlPanelView} from "@/components/cv-builder/control-components/utils/enums";

// Upload icon SVG
const UploadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="17 8 12 3 7 8"/>
        <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
);

export const ResumeList = ({...props}) => {
    const { user,resumeList, setResumeList,setResumeData,defaultCv,setControlPanelIndex } = useAppContext();
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [nextPage, setNextPage] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [deleteMode, setDeleteMode] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const containerRef = useRef(null);
    const fileInputRef = useRef(null);

    const fetchCvList = async (currentPage) => {
        try {
            setLoading(true);
            const res = await cvListAction({ page: currentPage });

            if (!res.success) {
                showErrorAlert(res.message);
                return;
            }
            if (currentPage === 1) {
                setResumeList(res.cvList.results);
            } else {
                setResumeList((prevCvList) => [...prevCvList, ...res.cvList.results]);
            }

            setNextPage(res.cvList.next);
            setControlPanelIndex(ControlPanelView.MainView)
        } catch (error) {
            console.error('Error fetching CV list:', error);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchCvList(page);
    }, [page]);

    const loadMoreCv = () => {
        if (nextPage) {
            setPage((prevPage) => prevPage + 1);
        }
    };

    const onClickNewCv = () => {
        setResumeData({...defaultCv});
        redirect('/dashboard/cvnew')
    }

    const onClickEditCv = (cv) => {
        if (deleteMode) return;
        setResumeData(cv);
        if (cv.is_uploaded) {
            redirect(`/dashboard/view/${cv.id}`);
        } else {
            redirect(`/dashboard/${cv.id}`);
        }
    }

    const onDeleteCv = async (e, cv) => {
        e.stopPropagation();
        const Swal = (await import('sweetalert2')).default;
        const result = await Swal.fire({
            title: 'Delete Resume?',
            text: `"${cv.title}" will be permanently deleted.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, delete it',
        });
        if (!result.isConfirmed) return;
        setDeletingId(cv.id);
        const res = await cvDeleteAction(cv.id);
        if (res.success) {
            setResumeList((prev) => prev.filter((r) => r.id !== cv.id));
        } else {
            showErrorAlert(res.message || 'Failed to delete.');
        }
        setDeletingId(null);
    };

    const handleWheel = (e) => {
        if (e.deltaY !== 0) {
            e.preventDefault();
            e.currentTarget.scrollLeft += e.deltaY * 4;
        }
    };

    useEffect(() => {
        const container = containerRef.current;
        container.addEventListener('wheel', handleWheel, { passive: false });
        return () => {
            container.removeEventListener('wheel', handleWheel);
        };
    }, []);

    // --- Upload Resume Logic ---
    const onClickUpload = () => {
        if (fileInputRef.current) fileInputRef.current.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Reset input so same file can be re-selected
        e.target.value = '';

        const ext = file.name.split('.').pop().toLowerCase();

        if (ext !== 'json' && ext !== 'pdf') {
            showErrorAlert('Unsupported file type. Please upload a .json or .pdf file.');
            return;
        }

        setUploading(true);
        try {
            let cvPayload;

            if (ext === 'json') {
                // --- Handle JSON ---
                const text = await readFileAsText(file);
                let parsed;
                try {
                    parsed = JSON.parse(text);
                } catch {
                    showErrorAlert('Invalid JSON file. Please upload a valid resume JSON.');
                    setUploading(false);
                    return;
                }
                if (typeof parsed !== 'object' || Array.isArray(parsed)) {
                    showErrorAlert('JSON must be a resume object, not an array.');
                    setUploading(false);
                    return;
                }
                cvPayload = {
                    id: 'new',
                    title: parsed.name || file.name.replace(/\.[^.]+$/, ''),
                    data: parsed,
                };
            } else if (ext === 'pdf') {
                const formData = new FormData();
                formData.append('pdf', file);
                const res = await cvParsePdfAction(formData);
                if (!res || !res.success) {
                    showErrorAlert(res?.message || 'Failed to parse PDF. Please try again.');
                    setUploading(false);
                    return;
                }
                setResumeList((prev) => [res.response, ...prev]);
                const Swal = (await import('sweetalert2')).default;
                await Swal.fire({
                    icon: 'success',
                    title: 'Resume Parsed!',
                    text: `"${res.response?.title || 'Your resume'}" has been added to your dashboard.`,
                    timer: 2500,
                    showConfirmButton: false,
                });
                setUploading(false);
                return;
            } else {
                showErrorAlert('Unsupported format. Only JSON is currently active.');
                setUploading(false);
                return;
            }

            const res = await cvCreateUpdate(cvPayload);
            if (!res || !res.success) {
                showErrorAlert(res?.message || 'Failed to upload resume. Please try again.');
                setUploading(false);
                return;
            }

            // Prepend the new CV to the list
            setResumeList((prev) => [res.response, ...prev]);

            // Show success
            const Swal = (await import('sweetalert2')).default;
            await Swal.fire({
                icon: 'success',
                title: 'Resume Uploaded!',
                text: `"${res.response?.title || 'Your resume'}" has been added to your dashboard.`,
                timer: 2500,
                showConfirmButton: false,
            });
        } catch (err) {
            console.error('Upload error:', err);
            showErrorAlert(`Something went wrong while uploading. Error: ${err.message || err.toString()}`);
        }
        setUploading(false);
    };

    return <div {...props}>

        {/* Hidden file input */}
        <input
            ref={fileInputRef}
            type="file"
            accept=".json,.pdf"
            style={{ display: 'none' }}
            onChange={handleFileChange}
        />

        <div className={"xl:dbpx relative h-auto w-full max-w-full"}>

            {/* Delete mode toggle */}
            <div className="flex justify-end px-8 mb-2">
                <button
                    onClick={() => setDeleteMode((prev) => !prev)}
                    className={`text-xs font-bold uppercase px-4 py-2 rounded-full transition-all ${
                        deleteMode
                            ? 'bg-red-500 text-white hover:bg-red-600'
                            : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                    }`}
                >
                    {deleteMode ? '✕ Cancel' : '🗑 Select to Delete'}
                </button>
            </div>
            {/* Container */}
            <div
                ref={containerRef}

                className="dbpx h-auto w-full overflow-x-auto scroll-smooth xl:px-0 grid max-w-full
                 auto-cols-min grid-flow-col gap-4 lg:min-w-0 p-8 scrollbar-thin
                 scrollbar-thumb-gray-500 scrollbar-track-gray-200">
                {/* Add Resume */}
                <button onClick={onClickNewCv}
                        className="flex appearance-none flex-col items-center hover:opacity-70 lg:flex">
                    <div
                        className="h-[254px] lg:w-38 flex w-38 items-center justify-center rounded-md border-2 border-dashed border-white ">
                        <AddIcon/>
                    </div>
                    <span className="mt-[10px] text-xs font-bold uppercase">Add resume</span>
                </button>

                {/* Upload Resume */}
                <button
                    onClick={onClickUpload}
                    disabled={uploading}
                    className="flex appearance-none flex-col items-center hover:opacity-70 lg:flex disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <div className="h-[254px] lg:w-38 flex w-38 items-center justify-center rounded-md border-2 border-dashed border-white relative">
                        {uploading ? (
                            <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-white"/>
                        ) : (
                            <UploadIcon/>
                        )}
                    </div>
                    <span className="mt-[10px] text-xs font-bold uppercase">
                        {uploading ? 'Uploading...' : 'Upload Resume'}
                    </span>
                </button>



                {resumeList.map((cv, index) => (
                    <div key={index} className="relative">
                        {/* Delete button overlay */}
                        {deleteMode && (
                            <button
                                onClick={(e) => onDeleteCv(e, cv)}
                                disabled={deletingId === cv.id}
                                className="absolute top-1 right-1 z-20 bg-red-500 hover:bg-red-600 text-white rounded-full w-7 h-7 flex items-center justify-center shadow-lg transition-all disabled:opacity-50"
                            >
                                {deletingId === cv.id
                                    ? <span className="animate-spin text-xs">⟳</span>
                                    : <span className="text-sm font-bold">✕</span>
                                }
                            </button>
                        )}
                        <ListContainer
                            cv={{title: cv.title}}
                            className={`hover:scale-105 transition-transform ${
                                deleteMode ? 'opacity-80 ring-2 ring-red-400 rounded-md' : ''
                            }`}
                            onClick={() => onClickEditCv(cv)}
                        >
                            <ResumePreview data={cv} isListItemPreview={true}/>
                        </ListContainer>
                    </div>
                ))}

                {/* Loading Spinner */}
                {loading && (
                    <div className="flex justify-center items-center w-full h-[254px] ml-10">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-primaryBlack"></div>
                    </div>
                )}

                {/* Load More Button */}
                {nextPage && !loading && (
                    <div
                        onClick={loadMoreCv}
                        className="flex appearance-none flex-col items-center hover:opacity-70 lg:flex">
                        <div
                            className="h-[254px] lg:w-38 flex w-38 items-center justify-center rounded-md border-2 border-dashed border-white ">
                            <LoadMoreIcon/>
                        </div>

                        <span className="mt-[10px] text-xs font-bold uppercase" onClick={loadMoreCv}>Load More</span>
                    </div>
                )}
            </div>
        </div>
    </div>

}

// --- File reading helpers ---
function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsText(file);
    });
}

function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
}