'use server'
import * as ThirdParty from "@/lib/auth";
import {getAccessToken} from "@/lib/server-utils";
import {redirect} from "next/navigation";

export async function cvListAction(formData) {
    try{
        const cookies = await getAccessToken();
        if (!cookies){
            redirect('/');
            return {message: "An Error Occurred, Please try again",
                success: false
            };
        }
        const cvList = await ThirdParty.GetCvList(cookies.value,formData.page);
        return {
            success: true,
            cvList
        }

    }catch (error){
        console.error(error);
    }
    return {message: "An Error Occurred, Please try again",
        success: false
    };
}




export async function cvCreateUpdate(cvData){
    try{
        const cookies = await getAccessToken();
        if (!cookies){
            redirect('/');
            return {message: "An Error Occurred, Please try again",
                success: false
            };
        }
        const response = await ThirdParty.CreateUpdateCv(cookies.value,cvData);
        return {
            success: true,
            response
        }

    }catch (error){
        console.error("cvCreateUpdate catch error", error);
        let errorMsg = "Upload Error: " + (error.message || String(error));
        if (error.response && error.response.data) {
             errorMsg = "Backend API Error: " + JSON.stringify(error.response.data);
        }
        return {
            message: errorMsg,
            success: false
        };
    }
}



export async function cvGetAction(cvId){

    try{
        const cookies = await getAccessToken();
        if (!cookies){
            redirect('/');
            return {message: "An Error Occurred, Please try again",
                success: false
            };
        }
        const cv = await ThirdParty.GetCv(cookies.value,cvId);
        return {
            success: true,
            cv
        }

    }catch (error){
        console.error(error);
    }
    return {message: "An Error Occurred, Please try again",
        success: false
    };
}


export async function cvScanAction(cvId, jdText) {
    try {
        const cookies = await getAccessToken();
        if (!cookies) {
            redirect('/');
            return {
                message: "An Error Occurred, Please try again",
                success: false
            };
        }
        const results = await ThirdParty.ScanCv(cookies.value, cvId, jdText);
        return {
            success: true,
            results
        }
    } catch (error) {
        console.error(error);
    }
    return {
        message: "An Error Occurred, Please try again",
        success: false
    };
}

export async function cvExtractPdfTextAction(formData) {
    try {
        const cookies = await getAccessToken();
        if (!cookies) {
            redirect('/');
            return { message: "An Error Occurred, Please try again", success: false };
        }
        const response = await ThirdParty.ExtractPdfText(cookies.value, formData);
        return { success: true, text: response.text };
    } catch (error) {
        console.error('cvExtractPdfTextAction error', error);
        return { message: error?.response?.data?.error || error.message || "PDF text extraction failed.", success: false };
    }
}

export async function cvParsePdfAction(formData) {
    try {
        const cookies = await getAccessToken();
        if (!cookies) {
            redirect('/');
            return { message: "An Error Occurred, Please try again", success: false };
        }
        const response = await ThirdParty.ParsePdfCv(cookies.value, formData);
        return { success: true, response };
    } catch (error) {
        console.error('cvParsePdfAction error', error);
        return {
            message: error?.response?.data?.error || error.message || "PDF parsing failed.",
            success: false
        };
    }
}

export async function cvDeleteAction(cvId) {
    try {
        const cookies = await getAccessToken();
        if (!cookies) {
            redirect('/');
            return { message: "An Error Occurred, Please try again", success: false };
        }
        await ThirdParty.DeleteCv(cookies.value, cvId);
        return { success: true };
    } catch (error) {
        console.error('cvDeleteAction error', error);
        return { message: error.message || "Delete failed.", success: false };
    }
}