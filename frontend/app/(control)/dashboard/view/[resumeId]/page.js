import CvReadOnlyView from "@/components/cv-builder/cv-readonly-view";
import {DndProvider} from "@/context/dnd-provider";

export default async function CvViewPage({ params }) {
    const { resumeId } = await params;
    return (
        <DndProvider>
            <CvReadOnlyView id={resumeId} />
        </DndProvider>
    );
}
