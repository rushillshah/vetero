import React, { useState, useCallback } from 'react';
import Button from '../common/Button';
import { ArrowUpTrayIcon } from '@heroicons/react/24/outline';

interface FileUploadProps {
  onFileUpload: (fileName: string, fileContent: string, fileMimeType: string) => void;
  isLoading?: boolean;
}

const ALLOWED_MIME_TYPES = [
  'text/plain',
  'text/markdown',
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document' // DOCX
];

const ALLOWED_EXTENSIONS_STRING = ".txt, .md, .pdf, .jpg, .jpeg, .png, .gif, .webp, .docx";

// Make mammoth available in the component scope from global window object
// pdfjsLib will also be accessed via window object
declare const mammoth: any; 

const FileUpload: React.FC<FileUploadProps> = ({ onFileUpload, isLoading }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      
      const isAllowedType = ALLOWED_MIME_TYPES.includes(file.type) || 
                            ALLOWED_EXTENSIONS_STRING.split(', ').some(ext => file.name.toLowerCase().endsWith(ext));
      
      const isDocxByName = file.name.toLowerCase().endsWith('.docx') && !file.type;

      if (!isAllowedType && !isDocxByName) {
         setError(`Invalid file type. Allowed types: ${ALLOWED_EXTENSIONS_STRING}. Detected: ${file.type || 'unknown'}`);
         setSelectedFile(null);
         event.target.value = ''; 
         return;
      }

      if (file.size > 10 * 1024 * 1024) { // 10MB limit
         setError('File is too large. Maximum size is 10MB.');
         setSelectedFile(null);
         event.target.value = ''; 
         return;
      }
      setSelectedFile(file);
      setError(null);
    }
  };

  const handleSubmit = useCallback(async () => {
    if (selectedFile) {
      setIsProcessingFile(true);
      setError(null);
      const reader = new FileReader();
      const fileMimeType = selectedFile.type || (selectedFile.name.toLowerCase().endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/octet-stream');
      const fileName = selectedFile.name;

      try {
        if (fileMimeType === 'application/pdf') {
          if (typeof (window as any).pdfjsLib === 'undefined' || !(window as any).pdfjsLib.getDocument) {
            console.error("FileUpload: pdfjsLib is not defined on window object.");
            setError("PDF processing library (pdf.js) failed to load. Please ensure you are connected to the internet and try refreshing the page. Check the browser console for 'CRITICAL FAILURE' messages from index.html. If the problem persists, PDF files cannot be processed at this time.");
            onFileUpload(fileName, `[CRITICAL: PDF.js library failed to load. Content of "${fileName}" could not be extracted.]`, fileMimeType);
            setIsProcessingFile(false);
            setSelectedFile(null);
            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
            if(fileInput) fileInput.value = '';
            return;
          }
          reader.onload = async (e) => {
            try {
              const arrayBuffer = e.target?.result as ArrayBuffer;
              if (!arrayBuffer) throw new Error('Could not read PDF file.');
              const pdf = await (window as any).pdfjsLib.getDocument({ data: arrayBuffer }).promise;
              let pdfText = '';
              for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                pdfText += textContent.items.map((item: any) => item.str).join(' ') + '\n';
              }
              onFileUpload(fileName, pdfText.trim(), fileMimeType);
            } catch (pdfError: any) {
              console.error('Error processing PDF:', pdfError);
              setError(`Error processing PDF: ${(pdfError as Error).message}. Using placeholder content.`);
              onFileUpload(fileName, `[PDF content of "${fileName}" could not be extracted due to: ${(pdfError as Error).message}]`, fileMimeType);
            } finally {
              setIsProcessingFile(false);
              setSelectedFile(null);
              const fileInput = document.getElementById('file-upload') as HTMLInputElement;
              if(fileInput) fileInput.value = '';
            }
          };
          reader.onerror = () => {
            setError('Error reading PDF file buffer.');
            setIsProcessingFile(false);
          };
          reader.readAsArrayBuffer(selectedFile);

        } else if (fileMimeType.includes('wordprocessingml.document')) { // DOCX
           if (typeof (window as any).mammoth === 'undefined') {
            console.error("FileUpload: mammoth is not defined on window object.");
            setError("DOCX processing library (mammoth.js) failed to load. Please check internet/CDN or refresh.");
            onFileUpload(fileName, `[CRITICAL: mammoth.js library failed to load. Content of "${fileName}" could not be extracted.]`, fileMimeType);
            setIsProcessingFile(false);
            setSelectedFile(null);
            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
            if(fileInput) fileInput.value = '';
            return;
          }
          reader.onload = async (e) => {
            try {
              const arrayBuffer = e.target?.result as ArrayBuffer;
              if (!arrayBuffer) throw new Error('Could not read DOCX file.');
              const result = await (window as any).mammoth.extractRawText({ arrayBuffer: arrayBuffer });
              onFileUpload(fileName, result.value.trim(), fileMimeType);
            } catch (docxError: any) { 
              console.error('Error processing DOCX:', docxError);
              setError(`Error processing DOCX: ${(docxError as Error).message}. Using placeholder content.`);
              onFileUpload(fileName, `[DOCX content of "${fileName}" could not be extracted due to: ${(docxError as Error).message}]`, fileMimeType);
            } finally {
              setIsProcessingFile(false);
              setSelectedFile(null);
              const fileInput = document.getElementById('file-upload') as HTMLInputElement;
              if(fileInput) fileInput.value = '';
            }
          };
          reader.onerror = () => {
            setError('Error reading DOCX file buffer.');
            setIsProcessingFile(false);
          };
          reader.readAsArrayBuffer(selectedFile);

        } else if (fileMimeType.startsWith('text/')) {
          reader.onload = (e) => {
            const content = e.target?.result as string;
            if (content) {
              onFileUpload(fileName, content, fileMimeType);
            } else {
              setError('Could not read text file content.');
            }
            setIsProcessingFile(false);
            setSelectedFile(null);
            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
            if(fileInput) fileInput.value = '';
          };
          reader.onerror = () => {
            setError('Error reading text file.');
            setIsProcessingFile(false);
          };
          reader.readAsText(selectedFile);

        } else { // Images and other types (handled as base64)
          reader.onload = (e) => {
            const content = e.target?.result as string; // base64 Data URL
            if (content) {
              onFileUpload(fileName, content, fileMimeType);
            } else {
              setError('Could not read file content.');
            }
            setIsProcessingFile(false);
            setSelectedFile(null);
            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
            if(fileInput) fileInput.value = '';
          };
          reader.onerror = () => {
            setError('Error reading file.');
            setIsProcessingFile(false);
          };
          reader.readAsDataURL(selectedFile);
        }
      } catch (generalError: any) {
        setError(`An unexpected error occurred during file processing: ${(generalError as Error).message}`);
        setIsProcessingFile(false);
        setSelectedFile(null);
        const fileInput = document.getElementById('file-upload') as HTMLInputElement;
        if(fileInput) fileInput.value = '';
      }

    } else {
        setError('Please select a file first.');
    }
  }, [selectedFile, onFileUpload]);

  return (
    <div className="p-4 border border-slate-300 rounded-lg bg-white shadow">
      <h3 className="text-lg font-semibold mb-3 text-neutral-dark">Upload Content File</h3>
      <div className="flex items-center space-x-3 mb-3">
        <label htmlFor="file-upload" className="cursor-pointer">
            <span className="inline-flex items-center px-4 py-2 bg-neutral-light border border-slate-300 rounded-md text-sm font-medium text-neutral-medium hover:bg-slate-200">
                <ArrowUpTrayIcon className="w-5 h-5 mr-2" />
                Choose File
            </span>
            <input 
              id="file-upload" 
              name="file-upload" 
              type="file" 
              className="sr-only" 
              onChange={handleFileChange} 
              accept={ALLOWED_EXTENSIONS_STRING}
            />
        </label>
        {selectedFile && <span className="text-sm text-neutral-medium break-all">{selectedFile.name}</span>}
      </div>
      
      {error && <p className="text-xs text-red-600 mb-2">{error}</p>}
      
      <Button onClick={handleSubmit} disabled={!selectedFile || isLoading || isProcessingFile} isLoading={isLoading || isProcessingFile}>
        {isProcessingFile ? 'Processing...' : 'Upload File'}
      </Button>
      <p className="mt-2 text-xs text-neutral-medium">Accepted types: TXT, MD, PDF, DOCX, JPG, PNG, GIF, WEBP. Max size: 10MB.</p>
    </div>
  );
};

export default FileUpload;