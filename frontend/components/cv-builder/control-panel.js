"use client";
import useAppContext from "@/hooks/useAppContext";
import {ControlPanelView} from "@/components/cv-builder/control-components/utils/enums"
import ResumeTitleDownload from "@/components/cv-builder/control-components/resume-title";
import ContactInformationPreview from "@/components/cv-builder/control-components/contact-information-preview";
import ContactInformationEdit from "@/components/cv-builder/control-components/contact-information-edit";
import ProfileEditor from "@/components/cv-builder/control-components/profile-editor";
import WorkExperienceItemEditor from "@/components/cv-builder/control-components/work-experience-item-editor";
import WorkExperienceEditor from "@/components/cv-builder/control-components/work-experience-editor";
import EducationEditor from "@/components/cv-builder/control-components/education-editor";
import EducationItemEditor from "@/components/cv-builder/control-components/education-item-editor";
import {useEffect, useState} from "react";
import CertificationEditor from "@/components/cv-builder/control-components/certification-editor";
import CertificationItemEditor from "@/components/cv-builder/control-components/certification-item-editor";
import SkillsEditor from "@/components/cv-builder/control-components/skills-editor";
import SkillItemEditor from "@/components/cv-builder/control-components/skill-item-editor";
import LanguagesEditor from "@/components/cv-builder/control-components/languages-editor";
import LanguageItemEditor from "@/components/cv-builder/control-components/languages-item-editor";
import useDndContext from "@/context/dnd-context";
import DroppableUtil from "@/components/cv-builder/utils/droppable-utils";
import ScanModal from "@/components/cv-builder/utils/scan-modal";
import { FaShieldAlt } from "react-icons/fa";


export default function ControlPanel({id}) {
    const {resumeData, controlPanel, currentEditIndex, user, setControlPanelIndex} = useAppContext();
    const [isLoaded, setIsLoaded] = useState(true);
    const [isScanModalOpen, setIsScanModalOpen] = useState(false);
    const {Draggable} = useDndContext();
    useEffect(() => {
        if (id === 'cvnew' && !resumeData.data.name) {
            setControlPanelIndex(ControlPanelView.PersonalDetailsEditor);
        }
        setIsLoaded(false);
    }, [id, resumeData.data.name, setControlPanelIndex]);

    const renderEditors = () => {
        const editors = {
            profile: <ProfileEditor />,
            workExperience: <WorkExperienceEditor />,
            education: <EducationEditor />,
            courses: <CertificationEditor />,
            skills: <SkillsEditor />,
            languages: <LanguagesEditor />,
            contactInformation: <ContactInformationPreview />,
        };

        return resumeData.data.order.map((section, index) => {
            return (
                <Draggable key={section} draggableId={section} index={index}>
                    {(provided) => (
                        <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={{ ...provided.draggableProps.style }}
                        >
                            {editors[section]}
                        </div>
                    )}
                </Draggable>
            );
        });
    };
    if (isLoaded)
        return <div>Preparing .... </div>

    return <div id={"ControlPanel"} className={"sidebar:px-6 w-full xl:px-8 2xl:px-10"}>
        <ResumeTitleDownload/>
        
        {/* ATS Scan Button */}
        <div className="mb-6">
            <button 
                onClick={() => {
                    if (id === 'cvnew') {
                        alert("Please save your resume first before scanning for an ATS score.");
                        return;
                    }
                    setIsScanModalOpen(true);
                }}
                className={`w-full flex items-center justify-center gap-2 font-bold py-3 px-6 rounded-2xl shadow-lg transition-all active:scale-[0.98] ${
                    id === 'cvnew' 
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed" 
                    : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-200"
                }`}
            >
                <FaShieldAlt className="text-xl" />
                <span>{id === 'cvnew' ? "SAVE CV TO SCAN" : "SCAN ATS SCORE"}</span>
            </button>
        </div>
        {controlPanel === ControlPanelView.MainView && <div>

            <DroppableUtil droppableId={"layout"} type={"LAYOUT"} >
                {renderEditors()}
            </DroppableUtil>
        </div>
        }

        {controlPanel === ControlPanelView.WorkExperienceEditor && <WorkExperienceItemEditor/>
        }


        {controlPanel === ControlPanelView.PersonalDetailsEditor && <ContactInformationEdit/>
        }
        {
            controlPanel === ControlPanelView.EducationEditor && <EducationItemEditor/>
        }

        {
            controlPanel === ControlPanelView.CertificationEditor && <CertificationItemEditor/>

        }
        {
            controlPanel === ControlPanelView.SkillsEditor && <SkillItemEditor/>
        }

        {
            controlPanel === ControlPanelView.LanguagesEditor && <LanguageItemEditor/>
        }

        <ScanModal 
            cvId={id} 
            isModalOpen={isScanModalOpen} 
            setIsModalOpen={setIsScanModalOpen} 
        />
    </div>
}