'use client';

import { useState, useEffect, useRef } from 'react';
// The import statement for pdfjs-dist was causing a compilation error.
// The library will now be loaded dynamically via a script tag to bypass this.

// --- Helper Components & Icons ---
// Icons for the UI elements using SVG
const ChatIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>;
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const SendIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>;
const RefreshCwIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M3 12a9 9 0 0 1 9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>;

// Loader animation component
const LoaderDots = () => <div className="flex items-center gap-2"><div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div><div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div><div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div></div>;

export default function RecruitmentPage() {
    // --- State Management using React Hooks ---
    const [page, setPage] = useState('main');
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [jdFile, setJdFile] = useState(null);
    const [resumeFiles, setResumeFiles] = useState([]);
    const [messages, setMessages] = useState([]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [status, setStatus] = useState(''); // New state to track analysis progress
    const [latestAnalysis, setLatestAnalysis] = useState(null);
    const [emailCandidate, setEmailCandidate] = useState(null);
    const [mailContent, setMailContent] = useState({ recipient: '', subject: '', body: '' });
    const [darkMode, setDarkMode] = useState(false);
    const [isPdfLibReady, setIsPdfLibReady] = useState(false); // New state to track if PDF library is loaded
    const chatContainerRef = useRef(null);

    // --- Effects ---
    // Initializes dark mode from local storage and auto-scrolls the chat window.
    // Also, dynamically loads the pdf.js library.
    useEffect(() => {
        const isDark = localStorage.getItem('theme') === 'dark';
        setDarkMode(isDark);
        setStatus('Loading PDF library...');
        
        // Dynamically load the pdf.js library to avoid module resolution errors
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.11.338/pdf.min.js';
        script.onload = () => {
            if (window.pdfjsLib) {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.11.338/pdf.worker.min.js';
                setIsPdfLibReady(true); // Set the state to true once the library is loaded
                setStatus('');
            }
        };
        document.body.appendChild(script);
        return () => {
            document.body.removeChild(script);
        };
    }, []);


    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [darkMode]);

    useEffect(() => {
        if (isChatOpen && messages.length === 0) {
            startNewChatSession();
        }
    }, [isChatOpen]);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    // --- Core Functions ---
    // Adds a new message to the chat state
    const addMessage = (sender, text, data = null) => {
        setMessages(prev => [...prev, { sender, text, data, id: crypto.randomUUID() }]);
    };

    // Clears the chat history and sends a new welcome message
    const startNewChatSession = () => {
        setMessages([]);
        const initialMessage = latestAnalysis
            ? "Hello! I can answer questions about the candidates you've analyzed."
            : "Hello! Please analyze some resumes first, then I can answer your questions.";
        addMessage('bot', initialMessage);
    };

    // Extracts text content from a PDF file using pdf.js
    const extractTextFromPdf = async (file) => {
        // This check prevents the function from running before the library is ready
        if (!window.pdfjsLib) {
            console.error("PDF library is not loaded yet.");
            throw new Error("PDF library is not loaded yet. Please wait a moment and try again.");
        }
        const reader = new FileReader();
        return new Promise((resolve, reject) => {
            reader.onload = async (event) => {
                try {
                    const typedarray = new Uint8Array(event.target.result);
                    const pdf = await window.pdfjsLib.getDocument(typedarray).promise;
                    let text = '';
                    for (let i = 1; i <= pdf.numPages; i++) {
                        const page = await pdf.getPage(i);
                        const content = await page.getTextContent();
                        text += content.items.map(item => item.str).join(' ');
                    }
                    resolve(text);
                } catch (error) { reject(error); }
            };
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    };

    // Main function to trigger the AI analysis
    const handleAnalyze = async () => {
        if (!jdFile || resumeFiles.length === 0) {
            console.error("Please upload both a Job Description and at least one resume first.");
            return;
        }
        setIsAnalyzing(true);
        setLatestAnalysis(null);

        try {
            // Updated to provide more detailed status updates
            setStatus('Parsing Job Description...');
            const jdText = await extractTextFromPdf(jdFile);

            setStatus('Parsing Resumes...');
            const resumesText = await Promise.all(
                resumeFiles.map(async (file) => ({
                    name: file.name,
                    content: await extractTextFromPdf(file),
                }))
            );
            setStatus('Sending data to AI...');


            // Construct the prompt for the AI model
            const analysisPrompt = `
                As an expert recruitment AI, analyze the following job description and resumes.
                For each resume, provide a detailed analysis based on the job description.
                Respond with ONLY a valid JSON object. Do not include any text before or after the JSON.
                The JSON object must have a key "candidate_rankings", which is an array of objects.
                Each object in the array must contain these exact keys:
                - "full_name": string
                - "email": string
                - "match_percentage": number (0-100)
                - "extracted_skills": array of strings (top 5 relevant skills)
                - "years_of_experience": number
                - "candidate_strengths": string (brief summary)
                - "reason_for_match_score": string (brief explanation)

                Job Description:
                ---
                ${jdText}
                ---

                Resumes:
                ---
                ${resumesText.map(r => `**Resume File: ${r.name}**\n${r.content}`).join('\n---\n')}
                ---
            `;

            // Use an environment variable for the API key in Next.js
            const apiKey = "";
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

            const payload = {
                contents: [{ role: "user", parts: [{ text: analysisPrompt }] }],
                generationConfig: { responseMimeType: "application/json" },
            };

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorBody = await response.text();
                throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorBody}`);
            }

            const result = await response.json();
            const analysisText = result.candidates[0].content.parts[0].text;
            const analysisJson = JSON.parse(analysisText);

            // Sort candidates by match percentage
            analysisJson.candidate_rankings.sort((a, b) => b.match_percentage - a.match_percentage);

            setLatestAnalysis(analysisJson);
            startNewChatSession();
        } catch (error) {
            console.error("Analysis Error:", error);
            addMessage('bot', `An error occurred during analysis: ${error.message}`);
        } finally {
            setIsAnalyzing(false);
            setStatus('');
        }
    };

    // Handles sending a message to the AI chat bot
    const handleSendMessage = async () => {
        const query = userInput.trim();
        if (!query || isLoading) return;

        addMessage('user', query);
        setUserInput('');
        setIsLoading(true);

        try {
            const isMailIntent = query.toLowerCase().includes('mail') || query.toLowerCase().includes('offer') || query.toLowerCase().includes('send') || query.toLowerCase().includes('invite');

            if (query.toLowerCase() === 'start over' || query.toLowerCase() === 'clear chat') {
                startNewChatSession();
            } else if (isMailIntent && latestAnalysis) {
                addMessage('bot', "Of course. You can prepare an email by clicking the buttons on any candidate's card. Who are you interested in?");
            } else {
                const conversationalPrompt = `
                    You are an AI recruitment assistant. Your context is the recently analyzed job description and candidate summaries.
                    Answer the user's question based on this context. Be concise and professional.

                    Analysis Context:
                    ${JSON.stringify(latestAnalysis, null, 2)}

                    User's Question:
                    ${query}
                `;

                const apiKey = "";
                const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

                const payload = {
                    contents: [{ role: "user", parts: [{ text: conversationalPrompt }] }],
                };

                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    const errorBody = await response.text();
                    throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorBody}`);
                }
                const result = await response.json();
                const botResponse = result.candidates[0].content.parts[0].text;
                addMessage('bot', botResponse);
            }
        } catch (error) {
            console.error("Chat Error:", error);
            addMessage('bot', `Sorry, I encountered an error: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    // Sets up the email composer with a pre-filled template
    const prepareEmail = (candidate, type) => {
        setEmailCandidate(candidate);
        setMailContent({
            recipient: candidate.email,
            subject: type === 'offer' ? `Job Offer: Exciting Opportunity with Our Team` : `Invitation to Interview`,
            body: type === 'offer'
                ? `Dear ${candidate.full_name},\n\nFollowing our review process, we were incredibly impressed with your profile and are delighted to extend an offer of employment.\n\nYour skills and experience are an excellent match for our team, with a calculated match of ${candidate.match_percentage}% to the job description.\n\nWe believe you will be a great asset and are excited about the possibility of you joining us. A detailed offer letter is attached for your review.\n\nBest regards,\nThe Hiring Team`
                : `Dear ${candidate.full_name},\n\nThank you for your interest. We were impressed by your resume and would like to invite you for an interview to discuss your qualifications further.\n\nPlease let us know what times work best for you for a brief call next week.\n\nBest regards,\nThe Hiring Team`
        });
        setPage('email');
    };

    // Simulates sending an email and then returns to the main page
    const handleSendEmail = async () => {
        setIsLoading(true);
        console.log("SIMULATING EMAIL SEND:", mailContent);
        await new Promise(resolve => setTimeout(resolve, 1500));
        addMessage('bot', '✅ Mail sent successfully!');
        setIsLoading(false);
        setPage('main');
        setTimeout(() => setIsChatOpen(true), 500);
    };

    // --- Render Functions ---
    if (page === 'email') {
        return (
            <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-4 sm:p-8 animate-fade-in">
                <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 sm:p-8">
                    <h1 className="text-3xl font-bold mb-6 text-gray-800 dark:text-gray-100">Compose Email</h1>
                    <div className="space-y-4">
                        <input type="email" value={mailContent.recipient} onChange={(e) => setMailContent(c => ({...c, recipient: e.target.value}))} className="w-full p-3 border dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200" />
                        <input type="text" value={mailContent.subject} onChange={(e) => setMailContent(c => ({...c, subject: e.target.value}))} className="w-full p-3 border dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200" />
                        <textarea rows="12" value={mailContent.body} onChange={(e) => setMailContent(c => ({...c, body: e.target.value}))} className="w-full p-3 border dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200" />
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                        <button onClick={() => setPage('main')} className="px-6 py-2 rounded-lg bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-500 transition">Cancel</button>
                        <button onClick={handleSendEmail} disabled={isLoading} className="px-6 py-2 rounded-lg bg-blue-600 text-white flex items-center gap-2 hover:bg-blue-700 transition disabled:opacity-50">
                            {isLoading ? 'Sending...' : 'Send Email'}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans transition-colors">
            {/* Dark Mode Toggle */}
            <button onClick={() => setDarkMode(!darkMode)} className="fixed top-6 right-6 p-2 rounded-full bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm hover:scale-110 transition z-50">
                {darkMode ? "☀" : "🌙"}
            </button>
            <div className="container mx-auto p-4 sm:p-8">
                {/* Header Section */}
                <header className="text-center mb-12">
                    <h1 className="text-5xl font-extrabold text-gray-800 dark:text-gray-100">Hiring Dashboard</h1>
                    <p className="mt-3 text-gray-600 dark:text-gray-400">Your AI-Powered Recruitment Hub</p>
                </header>

                {/* Main Content Grid */}
                <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Setup Section */}
                    <div className="lg:col-span-1 space-y-6">
                         <div className="bg-white dark:bg-gray-800/50 backdrop-blur-lg rounded-2xl shadow-lg p-6">
                             <h2 className="text-xl font-bold mb-4">1. Setup</h2>
                             <div>
                                 <label className="block font-semibold mb-2 text-sm">Job Description (.pdf)</label>
                                 <input type="file" accept=".pdf" onChange={(e) => setJdFile(e.target.files[0])} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:font-semibold file:bg-indigo-50 dark:file:bg-indigo-900/50 file:text-indigo-700 dark:file:text-indigo-300 hover:file:bg-indigo-100 dark:hover:file:bg-indigo-800/50 transition" />
                             </div>
                             <div className="mt-4">
                                 <label className="block font-semibold mb-2 text-sm">Upload Resumes (.pdf)</label>
                                 <input type="file" accept=".pdf" multiple onChange={(e) => setResumeFiles(Array.from(e.target.files))} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:font-semibold file:bg-indigo-50 dark:file:bg-indigo-900/50 file:text-indigo-700 dark:file:text-indigo-300 hover:file:bg-indigo-100 dark:hover:file:bg-indigo-800/50 transition" />
                             </div>
                         </div>
                         <button onClick={handleAnalyze} disabled={isAnalyzing || !isPdfLibReady} className="w-full py-3 rounded-xl font-bold text-lg bg-gradient-to-r from-indigo-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 disabled:opacity-60 text-white shadow-lg hover:shadow-xl transition-all">
                             {isAnalyzing ? (status || "Analyzing...") : isPdfLibReady ? "2. Analyze Resumes" : "Loading..."}
                         </button>
                    </div>

                    {/* Analysis Results Section */}
                    <div className="lg:col-span-2">
                        <div className="bg-white dark:bg-gray-800/50 backdrop-blur-lg rounded-2xl shadow-lg p-6 min-h-[300px]">
                            <h2 className="text-xl font-bold mb-4">3. Candidate Analysis</h2>
                            {isAnalyzing && <div className="flex justify-center items-center h-48"><LoaderDots /></div>}
                            {!isAnalyzing && !latestAnalysis && <div className="text-center text-gray-500 dark:text-gray-400 pt-16">Results will appear here after analysis.</div>}
                            {latestAnalysis && (
                                <div className="space-y-4">
                                    {latestAnalysis.candidate_rankings.map(c => (
                                        <div key={c.email} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl shadow-md hover:shadow-lg transition-shadow animate-fade-in-up">
                                            <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                                                <div>
                                                    <p className="font-bold text-lg text-indigo-600 dark:text-indigo-300">{c.full_name}</p>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">{c.email}</p>
                                                </div>
                                                <div className="text-lg font-bold text-green-600 dark:text-green-400 flex-shrink-0">
                                                    {c.match_percentage}% Match
                                                </div>
                                            </div>
                                            <div className="mt-4 border-t dark:border-gray-600 pt-4 space-y-3 text-sm">
                                                <p><strong>Experience:</strong> {c.years_of_experience} years</p>
                                                <p><strong>Strengths:</strong> {c.candidate_strengths}</p>
                                                <p><strong>Skills:</strong> <span className="text-gray-600 dark:text-gray-300">{c.extracted_skills.join(', ')}</span></p>
                                                <p><strong>Match Reason:</strong> {c.reason_for_match_score}</p>
                                            </div>
                                            <div className="flex gap-2 mt-4 border-t dark:border-gray-600 pt-3">
                                                <button onClick={() => prepareEmail(c, 'offer')} className="text-xs px-3 py-1 rounded-full bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/50 dark:text-green-200 dark:hover:bg-green-800/50 transition">Prepare Offer</button>
                                                <button onClick={() => prepareEmail(c, 'interview')} className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-800 hover:bg-blue-200 dark:bg-blue-900/50 dark:text-blue-200 dark:hover:bg-blue-800/50 transition">Send Interview Invite</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Floating Chat Button */}
            <button onClick={() => setIsChatOpen(!isChatOpen)} className="fixed bottom-8 right-8 bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-4 rounded-full shadow-2xl hover:scale-110 transition-transform duration-300 z-50">
                {isChatOpen ? <CloseIcon /> : <ChatIcon />}
            </button>

            {/* Chat Window */}
            <div className={`fixed bottom-24 right-8 w-[400px] h-[600px] bg-gray-100 dark:bg-gray-800 rounded-2xl shadow-2xl flex flex-col transition-all duration-300 ease-in-out z-40 ${isChatOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
                {/* Chat Header */}
                <div className="p-3 border-b dark:border-gray-700 flex justify-between items-center text-gray-800 dark:text-gray-100">
                    <span className="font-bold ml-4">AI Assistant</span>
                    <button onClick={startNewChatSession} title="Start new session" className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition"><RefreshCwIcon/></button>
                </div>

                {/* Chat Messages */}
                <div ref={chatContainerRef} className="flex-1 p-4 space-y-4 overflow-y-auto">
                    {messages.map(msg => (
                        <div key={msg.id} className={`flex items-end gap-2 animate-fade-in-up ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.sender === 'bot' && <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex-shrink-0"></div>}
                            <div className={`max-w-md p-3 rounded-2xl ${msg.sender === 'user' ? 'bg-blue-500 text-white rounded-br-none' : 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-none'}`}>
                                <p className="whitespace-pre-wrap text-sm">{msg.text}</p>
                            </div>
                        </div>
                    ))}
                    {isLoading && <div className="flex items-end gap-2"><div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex-shrink-0"></div><div className="p-3 rounded-2xl bg-white dark:bg-gray-700"><LoaderDots /></div></div>}
                </div>

                {/* Chat Input */}
                <div className="p-3 border-t dark:border-gray-700">
                    <div className="flex items-center gap-2 bg-white dark:bg-gray-700 rounded-full p-1">
                        <input type="text" value={userInput} onChange={(e) => setUserInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Ask about candidates..." className="w-full px-3 py-1 bg-transparent focus:outline-none text-sm text-gray-800 dark:text-gray-200" />
                        <button onClick={handleSendMessage} disabled={isLoading} className="p-2 bg-blue-500 text-white rounded-full disabled:opacity-50 hover:bg-blue-600 transition"><SendIcon /></button>
                    </div>
                </div>
            </div>
        </div>
    );
}

