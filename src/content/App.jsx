import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StructuredSourceParser } from '../lib/parser';
import { scanFormSchema } from '../lib/scanner';
import { PopulateStorage } from '../lib/storage';
import { CheckSquare2, Type } from 'lucide-react';

const App = ({ shadowRoot }) => {
    const [view, setView] = useState('input'); // setup, input, loading, review
    const [audioContext, setAudioContext] = useState(null); // Recorded audio as context for LLM
    const [config, setConfig] = useState({ provider: 'gemini', apiKey: '' });
    const [theme, setTheme] = useState('light');
    const [context, setContext] = useState('');
    const [textBlocks, setTextBlocks] = useState([{ id: 1, label: 'Main Context', content: '' }]);
    const [sources, setSources] = useState([]);
    const [detectedFields, setDetectedFields] = useState([]);
    const [drafts, setDrafts] = useState([]);
    const [busy, setBusy] = useState(false);
    const [isNotion, setIsNotion] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [error, setError] = useState(null);
    const recognitionRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const [isProcessingAudio, setIsProcessingAudio] = useState(false);
    const [tabId, setTabId] = useState(null);
    const [nextBlockId, setNextBlockId] = useState(2);
    const [isLoadingSession, setIsLoadingSession] = useState(true); // Session restoration loading state

    // Enhanced error handling state
    const [fillStatus, setFillStatus] = useState(null); // { successful: [], failed: [], total: 0 }
    const [verifyMode, setVerifyMode] = useState(false);
    const [fieldValidation, setFieldValidation] = useState(null); // { valid: [], stale: [], changed: false }

    const normalizeText = (text) => {
        return (text || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    };

    // Levenshtein distance for fuzzy string matching
    const levenshteinDistance = (str1, str2) => {
        const len1 = str1.length;
        const len2 = str2.length;
        const matrix = Array(len1 + 1).fill(null).map(() => Array(len2 + 1).fill(0));

        for (let i = 0; i <= len1; i++) matrix[i][0] = i;
        for (let j = 0; j <= len2; j++) matrix[0][j] = j;

        for (let i = 1; i <= len1; i++) {
            for (let j = 1; j <= len2; j++) {
                const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
                matrix[i][j] = Math.min(
                    matrix[i - 1][j] + 1,      // deletion
                    matrix[i][j - 1] + 1,      // insertion
                    matrix[i - 1][j - 1] + cost // substitution
                );
            }
        }

        return matrix[len1][len2];
    };

    // Calculate similarity score (0-1) based on Levenshtein distance
    const calculateSimilarity = (str1, str2) => {
        const maxLen = Math.max(str1.length, str2.length);
        if (maxLen === 0) return 1;
        const distance = levenshteinDistance(str1, str2);
        return 1 - (distance / maxLen);
    };

    const scoreTextMatch = (a, b) => {
        if (!a || !b) return 0;

        const normA = a.toLowerCase().trim();
        const normB = b.toLowerCase().trim();

        // Exact match
        if (normA === normB) return 1;

        // One contains the other
        if (normA.includes(normB) || normB.includes(normA)) return 0.95;

        // Token overlap
        const aTokens = a.split(' ').filter(Boolean);
        const bTokens = b.split(' ').filter(Boolean);
        if (aTokens.length === 0 || bTokens.length === 0) return 0;
        const overlap = aTokens.filter(token => bTokens.includes(token)).length;
        const tokenScore = overlap / Math.max(aTokens.length, bTokens.length);

        // Levenshtein similarity
        const levScore = calculateSimilarity(normA, normB);

        // Return the best score
        return Math.max(tokenScore, levScore);
    };

    // Map numeric values to text equivalents
    const mapNumericToText = (value) => {
        const str = String(value).trim().toLowerCase();

        // Boolean mappings
        const booleanMappings = {
            '1': 'yes', 'true': 'yes', 'y': 'yes', 't': 'yes',
            '0': 'no', 'false': 'no', 'n': 'no', 'f': 'no'
        };

        if (booleanMappings[str]) {
            return booleanMappings[str];
        }

        // Ordinal mappings (1→first, 2→second, etc.)
        const ordinalMappings = {
            '1': 'first', '2': 'second', '3': 'third', '4': 'fourth',
            '5': 'fifth', '6': 'sixth', '7': 'seventh', '8': 'eighth',
            '9': 'ninth', '10': 'tenth'
        };

        return ordinalMappings[str] || value;
    };

    // Common abbreviation mappings
    const expandAbbreviation = (text) => {
        const str = String(text).trim().toUpperCase();

        // US State abbreviations
        const stateAbbreviations = {
            'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
            'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
            'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
            'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
            'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
            'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
            'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
            'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
            'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
            'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
            'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
            'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
            'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia'
        };

        // Common abbreviations
        const commonAbbreviations = {
            'ST': 'Street', 'AVE': 'Avenue', 'BLVD': 'Boulevard', 'RD': 'Road',
            'DR': 'Drive', 'LN': 'Lane', 'CT': 'Court', 'PL': 'Place',
            'APT': 'Apartment', 'STE': 'Suite', 'DEPT': 'Department',
            'JR': 'Junior', 'SR': 'Senior', 'MR': 'Mister', 'MRS': 'Misses',
            'MS': 'Miss', 'PHD': 'PhD', 'MD': 'MD'
        };

        return stateAbbreviations[str] || commonAbbreviations[str] || text;
    };

    const splitMultiAnswer = (answer) => {
        if (!answer) return [];
        if (Array.isArray(answer)) return answer;
        return String(answer)
            .split(/,|;| and /i)
            .map(part => part.trim())
            .filter(Boolean);
    };

    const normalizeAnswerValue = (answer, field) => {
        if (field.type === 'checkbox') return splitMultiAnswer(answer);
        return typeof answer === 'string' ? answer.trim() : String(answer || '').trim();
    };

    const matchOption = (options, answer) => {
        if (!options || options.length === 0 || !answer) return null;

        const answerStr = String(answer).trim();
        if (!answerStr) return null;

        // Try multiple matching strategies
        let best = null;
        let bestScore = 0;

        options.forEach(option => {
            const optionLabel = option.label || option.value || '';
            if (!optionLabel) return;

            let currentScore = 0;

            // Strategy 1: Direct normalized match
            const normalizedAnswer = normalizeText(answerStr);
            const normalizedOption = normalizeText(optionLabel);
            const directScore = scoreTextMatch(normalizedAnswer, normalizedOption);
            currentScore = Math.max(currentScore, directScore);

            // Strategy 2: Try numeric mapping (1→Yes, 0→No, etc.)
            const numericMapped = mapNumericToText(answerStr);
            if (numericMapped !== answerStr) {
                const numericScore = scoreTextMatch(normalizeText(numericMapped), normalizedOption);
                currentScore = Math.max(currentScore, numericScore);
            }

            // Strategy 3: Try abbreviation expansion (CA→California)
            const expandedAnswer = expandAbbreviation(answerStr);
            if (expandedAnswer !== answerStr) {
                const expandedScore = scoreTextMatch(normalizeText(expandedAnswer), normalizedOption);
                currentScore = Math.max(currentScore, expandedScore);
            }

            // Strategy 4: Try matching option abbreviation to answer
            const expandedOption = expandAbbreviation(optionLabel);
            if (expandedOption !== optionLabel) {
                const optionExpandedScore = scoreTextMatch(normalizedAnswer, normalizeText(expandedOption));
                currentScore = Math.max(currentScore, optionExpandedScore);
            }

            // Strategy 5: Check if answer is an index (e.g., "1" for first option)
            const answerAsNum = parseInt(answerStr);
            if (!isNaN(answerAsNum) && answerAsNum >= 1 && answerAsNum <= options.length) {
                const targetIndex = answerAsNum - 1;
                if (options[targetIndex] === option) {
                    currentScore = Math.max(currentScore, 0.85);
                }

                // Also try ordinal mapping (1→first)
                const ordinalText = mapNumericToText(answerStr);
                const ordinalScore = scoreTextMatch(normalizeText(ordinalText), normalizedOption);
                currentScore = Math.max(currentScore, ordinalScore);
            }

            if (currentScore > bestScore) {
                bestScore = currentScore;
                best = option;
            }
        });

        // Lower threshold from 0.4 to 0.3 to catch more fuzzy matches
        return bestScore >= 0.3 ? best : null;
    };

    const clickOption = (option) => {
        if (!option?.selector) return;
        const el = document.querySelector(option.selector);
        if (el) {
            el.click();
        }
    };

    const getFieldElement = (field) => {
        if (field.selector) {
            const el = document.querySelector(field.selector);
            if (el) return el;
        }
        if (field.containerSelector) {
            const container = document.querySelector(field.containerSelector);
            if (!container) return null;
            return container.querySelector('input[type="text"], input[type="email"], input[type="number"], textarea, [role="textbox"]');
        }
        return null;
    };

    const isChoiceType = (type) => {
        const normalized = String(type || '').toLowerCase();
        return ['radio', 'checkbox', 'select'].includes(normalized);
    };

    useEffect(() => {
        const initSession = async () => {
            setIsLoadingSession(true);
            try {
                // Load config first
                const saved = await PopulateStorage.getConfig();
                if (saved.apiKey) {
                    setConfig(saved);
                } else {
                    setView('setup');
                }

                // Load and apply theme
                const savedTheme = await PopulateStorage.getTheme();
                setTheme(savedTheme);
                if (shadowRoot?.host) {
                    shadowRoot.host.setAttribute('data-theme', savedTheme);
                }

                // Get tab ID for session management using promisified chrome API
                const response = await new Promise((resolve) => {
                    chrome.runtime.sendMessage({ type: 'GET_TAB_ID' }, (res) => {
                        if (chrome.runtime.lastError) {
                            resolve(null);
                        } else {
                            resolve(res);
                        }
                    });
                });

                if (response?.tabId) {
                    setTabId(response.tabId);

                    // Restore session for this tab - await to ensure completion before other operations
                    const domain = window.location.hostname;
                    const session = await PopulateStorage.getSession(response.tabId, domain);
                    if (session) {
                        setDetectedFields(session.detectedFields || []);
                        setDrafts(session.drafts || []);
                        setContext(session.context || '');
                        setTextBlocks(session.textBlocks || [{ id: 1, label: 'Main Context', content: '' }]);
                        setSources(session.sources || []);
                        if (session.view && session.view !== 'loading') {
                            setView(session.view);
                        }
                    }
                }

                setIsNotion(window.location.hostname.includes('notion.so'));
            } catch (err) {
                setError('Failed to restore session. Starting fresh.');
            } finally {
                setIsLoadingSession(false);
            }
        };
        initSession();
    }, [shadowRoot]);

    // Auto-save session state - only after session restoration is complete
    useEffect(() => {
        if (!tabId || isLoadingSession) return;

        const saveSession = async () => {
            try {
                const domain = window.location.hostname;
                await PopulateStorage.saveSession(tabId, domain, {
                    detectedFields,
                    drafts,
                    context,
                    textBlocks,
                    sources,
                    view: view === 'loading' ? 'input' : view
                });
            } catch (err) {
                // Session save failed - non-critical error
            }
        };

        const timeout = setTimeout(saveSession, 500);
        return () => clearTimeout(timeout);
    }, [tabId, isLoadingSession, detectedFields, drafts, context, textBlocks, sources, view]);

    const toggleTheme = async () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        if (shadowRoot?.host) {
            shadowRoot.host.setAttribute('data-theme', newTheme);
        }
        await PopulateStorage.setTheme(newTheme);
    };

    const handleFileDrop = async (e) => {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files);
        const parsedSources = await Promise.all(
            files.map(f => StructuredSourceParser.parseFile(f))
        );
        setSources([...sources, ...parsedSources]);
    };

    const handlePullNotion = async () => {
        setBusy(true);
        const data = await StructuredSourceParser.extractNotionDatabase();
        if (data) {
            setSources([...sources, data]);
        }
        setBusy(false);
    };

    // Text block management
    const addTextBlock = () => {
        setTextBlocks([...textBlocks, { id: nextBlockId, label: '', content: '' }]);
        setNextBlockId(nextBlockId + 1);
    };

    const updateTextBlock = (id, field, value) => {
        setTextBlocks(textBlocks.map(block =>
            block.id === id ? { ...block, [field]: value } : block
        ));
    };

    const deleteTextBlock = (id) => {
        if (textBlocks.length > 1) {
            setTextBlocks(textBlocks.filter(block => block.id !== id));
        }
    };

    // Convert audio blob to base64
    const audioBlobToBase64 = (blob) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    };

    // LLM-based voice recording with MediaRecorder API
    const startVoiceRecording = async () => {
        try {
            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            // Initialize MediaRecorder
            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus'
            });
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                // Stop all tracks to release microphone
                stream.getTracks().forEach(track => track.stop());

                // Process the recorded audio
                await processRecordedAudio();
            };

            mediaRecorder.onerror = (event) => {
                setError(`Recording error: ${event.error}`);
                setIsRecording(false);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            setError(null);
        } catch (err) {
            setError('Microphone access denied or not available');
        }
    };

    const processRecordedAudio = async () => {
        setIsProcessingAudio(true);

        try {
            // Create audio blob from chunks
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm;codecs=opus' });

            if (audioBlob.size === 0) {
                throw new Error('No audio data recorded');
            }

            // Audio size limit: 50MB max to prevent memory issues
            const MAX_AUDIO_SIZE = 50 * 1024 * 1024; // 50MB
            if (audioBlob.size > MAX_AUDIO_SIZE) {
                throw new Error('Recording too long. Please keep recordings under 5 minutes.');
            }

            // Convert to base64 and store as context (will be sent with form analysis)
            const audioBase64 = await audioBlobToBase64(audioBlob);
            setAudioContext({
                data: audioBase64,
                size: audioBlob.size,
                timestamp: Date.now()
            });

            // Show success message
            setError(null);
        } catch (err) {
            setError(`Voice processing failed: ${err.message}`);
            setAudioContext(null);
        } finally {
            setIsProcessingAudio(false);
            audioChunksRef.current = [];
        }
    };

    const transcribeWithLLM = async (audioBase64) => {
        return new Promise((resolve, reject) => {
            const payload = {
                provider: config.provider,
                apiKey: config.apiKey,
                audioData: audioBase64,
                prompt: `Transcribe this audio recording intelligently for form-filling purposes.

TASKS:
1. Transcribe all spoken content with perfect grammar and punctuation
2. Remove filler words (um, uh, like, you know, so, basically, actually)
3. Extract and structure any form-relevant information:
   - Personal details (name, email, phone, address)
   - Dates (format as: Month DD, YYYY)
   - Numbers and measurements
   - Yes/No responses (convert "yeah, yep, sure" → "Yes", "nah, nope" → "No")
   - Multiple choice selections
4. Format structured data clearly with line breaks between distinct pieces of information
5. If user is dictating specific fields, format as: "Field: Value"

Return only the cleaned, structured transcription text. No explanations, no markdown, no meta-commentary.`,
                systemInstruction: 'You are an intelligent transcription assistant specialized in extracting form data from voice. Your goal is to produce clean, structured text that can be directly used to populate form fields. Remove all filler words, fix grammar issues, and organize information logically.'
            };

            chrome.runtime.sendMessage({
                type: 'TRANSCRIBE_AUDIO',
                payload
            }, (res) => {
                if (chrome.runtime.lastError) {
                    reject(new Error('Extension communication error'));
                } else if (res?.success) {
                    resolve(res.text);
                } else {
                    reject(new Error(res?.error || 'Transcription failed'));
                }
            });
        });
    };

    const stopVoiceRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current = null;
        }
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }
        setIsRecording(false);
    };

    const toggleVoiceRecording = () => {
        if (isRecording) {
            stopVoiceRecording();
        } else {
            startVoiceRecording();
        }
    };

    const handleAnalyze = async () => {
        setView('loading');
        setError(null);

        // Stop any ongoing recording
        if (isRecording) {
            stopVoiceRecording();
        }

        // GUARANTEED safety timeout - will reset view after 65 seconds no matter what
        const safetyTimeout = setTimeout(() => {
            setError('Request timed out. Please try again.');
            setView('input');
        }, 65000);

        try {
            const fields = scanFormSchema();
            setDetectedFields(fields);

            if (fields.length === 0) {
                clearTimeout(safetyTimeout);
                setError('No form fields detected on this page');
                setView('input');
                return;
            }

            // Combine all sources: files, text blocks, and legacy context
            const textBlocksContent = textBlocks
                .filter(block => block.content.trim())
                .map(block => {
                    const label = block.label.trim() || 'Untitled Block';
                    return `--- From ${label} ---\n${block.content.trim()}`;
                })
                .join('\n\n');

            const combinedContext = [
                ...sources.map(s => s.content),
                textBlocksContent,
                context // Keep legacy context for backward compatibility
            ].filter(Boolean).join('\n\n').trim();

            if (!combinedContext) {
                clearTimeout(safetyTimeout);
                setError('Please provide some context (text, file, or voice input)');
                setView('input');
                return;
            }

            // Add timeout to prevent infinite loading
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timed out after 60 seconds. Try again with simpler context.')), 60000)
            );

            const shot = await Promise.race([
                new Promise((resolve, reject) => {
                    chrome.runtime.sendMessage({ type: 'CAPTURE_SCREEN' }, (res) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error('Failed to capture screenshot'));
                        } else {
                            resolve(res);
                        }
                    });
                }),
                timeoutPromise
            ]).catch(() => {
                return { success: false };
            });
            const imageData = shot?.success ? shot.dataUrl : null;

            // Call LLM through background script with timeout
            const response = await Promise.race([
                new Promise((resolve, reject) => {
                    // Build enhanced field list for LLM with better formatting
                    const questionList = fields.map((f, idx) => {
                        let question = `${idx + 1}. ${f.label || '(unlabeled)'}`;
                        if (f.options && f.options.length > 0) {
                            const optionType = f.type === 'checkbox' ? 'MULTI-SELECT' : 'SINGLE CHOICE';
                            const optionsList = f.options.map(o => o.label || o.value).join(' | ');
                            question += ` [${optionType}: ${optionsList}]`;
                        } else {
                            question += ` [${f.type || 'text'} input]`;
                        }
                        return question;
                    }).join('\n');

                    const payload = {
                        provider: config.provider,
                        apiKey: config.apiKey,
                        audioData: audioContext?.data || null,
                        prompt: `Fill this form accurately using the provided context data.

FORM FIELDS:
${questionList}

AVAILABLE CONTEXT:
${combinedContext}

${audioContext ? 'VOICE RECORDING:\nA voice recording is attached containing additional spoken context. Transcribe and extract any relevant form data from it.\n' : ''}${imageData ? 'VISUAL REFERENCE:\nSee attached screenshot for form layout and additional visual context.\n' : ''}MAPPING RULES:
1. EXACT MATCHING: Prefer exact text matches from context first
2. FUZZY MATCHING: Intelligently handle common variations:
   - Abbreviations: CA → California, St → Street, Dr → Doctor
   - Numbers to boolean: 1/yes/true/y → Yes, 0/no/false/n → No
   - Synonyms: Phone/Mobile/Cell, Email/Electronic Mail
   - Case insensitive matching throughout
3. MULTI-SELECT: For [MULTI-SELECT] fields, return an array with ALL matching option labels
4. SINGLE CHOICE: For [SINGLE CHOICE] fields, return exactly ONE option label from the list
5. MISSING DATA: If no match found in context, return empty string "" (DO NOT guess or make up data)
6. OPTION MATCHING: When context contains similar but not exact option text, map to closest available option
7. NUMERIC MAPPING: Map numeric answers (1,2,3) to ordinal options when appropriate

REQUIRED OUTPUT FORMAT:
Return a JSON object with an "answers" array. Each answer must include:
- "question": The exact field label
- "answer": The matched value (string for single, array for multi-select, or "" if not found)
- "confidence": Number 0-100 indicating match quality (100=exact, 80-99=fuzzy, <80=uncertain)
- "source": Brief note about where answer came from

Example:
{
  "answers": [
    {"question": "Full Name", "answer": "Atul Rokkam", "confidence": 100, "source": "direct match from context"},
    {"question": "State", "answer": "California", "confidence": 95, "source": "mapped from CA"},
    {"question": "Available?", "answer": "Yes", "confidence": 90, "source": "mapped from 1"},
    {"question": "Hobbies", "answer": ["Sports", "Reading"], "confidence": 100, "source": "multi-select from context"},
    {"question": "Unknown Field", "answer": "", "confidence": 0, "source": "not found in context"}
  ]
}

Return ONLY valid JSON, no markdown code blocks, no explanation text.`,
                        systemInstruction: "You are an intelligent form-filling assistant specializing in accurately mapping user data to form fields. Your primary goals: (1) Match answers from context with extreme accuracy, (2) Handle abbreviations, synonyms, and numeric mappings intelligently, (3) Never hallucinate or fabricate information, (4) Provide confidence scores for each mapping. Always return valid JSON only.",
                        imageData
                    };

                    chrome.runtime.sendMessage({
                        type: 'CALL_LLM',
                        payload
                    }, (res) => {
                        if (chrome.runtime.lastError) {
                            reject(new Error('Extension communication error. Try reloading the page.'));
                        } else if (res?.success) {
                            resolve(res.data);
                        } else {
                            reject(new Error(res?.error || 'Invalid API key or quota exceeded'));
                        }
                    });
                }),
                timeoutPromise
            ]);

            if (!response || !Array.isArray(response) || response.length === 0) {
                clearTimeout(safetyTimeout);
                setError('No mappings found. Try providing more context.');
                setView('input');
                return;
            }

            // Match LLM response to detected fields by label similarity
            const normalizedFields = fields.map(field => ({
                field,
                normalized: normalizeText(field.label || '')
            }));

            const mappedDrafts = response.map(answer => {
                const question = answer.question || answer.label || '';
                const normalizedQuestion = normalizeText(question);
                if (!normalizedQuestion) return null;

                let bestMatch = null;
                let bestScore = 0;
                normalizedFields.forEach(({ field, normalized }) => {
                    const score = scoreTextMatch(normalizedQuestion, normalized);
                    if (score > bestScore) {
                        bestScore = score;
                        bestMatch = field;
                    }
                });

                if (!bestMatch || bestScore < 0.4) {
                    return null;
                }

                return {
                    id: bestMatch.id,
                    label: bestMatch.label,
                    value: normalizeAnswerValue(answer.answer, bestMatch),
                    source: answer.source || 'AI extracted',
                    fieldType: bestMatch.type,
                    name: bestMatch.name,
                    confidence: answer.confidence || 80
                };
            }).filter(Boolean);

            if (mappedDrafts.length === 0) {
                clearTimeout(safetyTimeout);
                setError('Could not match LLM responses to form fields. Try a different prompt.');
                setView('input');
                return;
            }

            clearTimeout(safetyTimeout);
            setDrafts(mappedDrafts);
            setView('review');
        } catch (err) {
            clearTimeout(safetyTimeout);
            setError(err.message || 'Something went wrong');
            setView('input');
        }
    };

    // Pre-fill validation: Check if all selectors still exist
    const validateFieldSelectors = () => {
        const results = {
            valid: [],
            stale: [],
            changed: false
        };

        detectedFields.forEach(field => {
            let found = false;

            // Check primary selector
            if (field.selector) {
                const el = document.querySelector(field.selector);
                if (el) {
                    found = true;
                }
            }

            // Check container selector
            if (!found && field.containerSelector) {
                const container = document.querySelector(field.containerSelector);
                if (container) {
                    found = true;
                }
            }

            // Check by name
            if (!found && field.name) {
                const el = document.querySelector(`[name="${CSS.escape(field.name)}"]`);
                if (el) {
                    found = true;
                }
            }

            if (found) {
                results.valid.push(field.label);
            } else {
                results.stale.push(field.label);
                results.changed = true;
            }
        });

        return results;
    };

    // Retry helper with exponential backoff
    const retryWithBackoff = async (fn, fieldLabel, maxRetries = 3) => {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const result = await fn();
                if (result) {
                    return { success: true, attempt };
                }
            } catch (err) {
                if (attempt < maxRetries) {
                    // Exponential backoff: 100ms, 200ms, 400ms
                    const delay = 100 * Math.pow(2, attempt - 1);
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }
        }
        return { success: false, attempts: maxRetries };
    };

    // Verify mode: Highlight fields without filling
    const handleVerify = () => {

        const validation = validateFieldSelectors();
        setFieldValidation(validation);

        if (validation.changed) {
            setError(`Warning: ${validation.stale.length} field(s) have changed since scanning. Please re-scan the form.`);
            return;
        }

        // Highlight all fields that will be filled
        drafts.forEach(draft => {
            const field = detectedFields.find(f => f.id === draft.id);
            if (!field) return;

            const el = document.querySelector(field.selector || field.containerSelector);
            if (el) {
                el.style.outline = '3px solid #10b981';
                el.style.outlineOffset = '2px';
                el.style.transition = 'outline 0.3s ease';

                // Remove highlight after 3 seconds
                setTimeout(() => {
                    el.style.outline = '';
                    el.style.outlineOffset = '';
                }, 3000);
            }
        });

        setVerifyMode(true);
        setTimeout(() => setVerifyMode(false), 3000);
    };

    const handleFill = async (skipValidation = false) => {
        // Pre-fill validation
        if (!skipValidation) {
            const validation = validateFieldSelectors();
            setFieldValidation(validation);

            if (validation.changed && validation.stale.length > 0) {
                setError(`DOM has changed! ${validation.stale.length} field(s) no longer found: ${validation.stale.join(', ')}. Please re-scan the form.`);
                return;
            }
        }

        setBusy(true);
        setFillStatus({ successful: [], failed: [], total: drafts.length });

        // Helper function to try clicking with retry logic
        const tryClick = (element, maxRetries = 3) => {
            for (let i = 0; i < maxRetries; i++) {
                try {
                    element.click();
                    element.dispatchEvent(new Event('change', { bubbles: true }));
                    element.dispatchEvent(new Event('input', { bubbles: true }));
                    return true;
                } catch (err) {
                    if (i < maxRetries - 1) {
                        // Wait a bit before retrying
                        setTimeout(() => {}, 50);
                    }
                }
            }
            return false;
        };

        // Helper function to find element with fallback strategies
        const findElementWithFallback = (field) => {
            // Strategy 1: Use the provided selector
            if (field.selector) {
                const el = document.querySelector(field.selector);
                if (el) return el;
            }

            // Strategy 2: Use container selector
            if (field.containerSelector) {
                const container = document.querySelector(field.containerSelector);
                if (container) {
                    const el = container.querySelector('input[type="text"], input[type="email"], input[type="number"], textarea, [role="textbox"], [contenteditable="true"]');
                    if (el) return el;
                }
            }

            // Strategy 3: Try finding by name attribute
            if (field.name) {
                const el = document.querySelector(`[name="${CSS.escape(field.name)}"]`);
                if (el) return el;
            }

            // Strategy 4: Try finding by aria-label
            if (field.label) {
                const el = document.querySelector(`[aria-label="${field.label}"]`);
                if (el) return el;
            }

            return null;
        };

        // Helper function for robust radio button selection with fuzzy matching
        const selectRadioOption = (field, choice) => {
            // Try Google Forms style options first
            if (field.options?.length > 0) {
                const matchedOption = matchOption(field.options, choice);
                if (matchedOption?.selector) {
                    const el = document.querySelector(matchedOption.selector);
                    if (el && tryClick(el)) {
                        return true;
                    }
                }
            }

            // Fallback: Try standard HTML radio buttons
            if (!field.name) {
                return false;
            }

            // Find all radio buttons in the group
            const radioGroup = document.querySelectorAll(`input[type="radio"][name="${CSS.escape(field.name)}"], [role="radio"][name="${CSS.escape(field.name)}"]`);
            let matched = false;

            radioGroup.forEach(radio => {
                if (matched) return; // Skip if already matched

                // Collect all possible labels for this radio button
                const possibleLabels = [];

                // 1. Value attribute
                if (radio.value) possibleLabels.push(radio.value);

                // 2. aria-label attribute
                const ariaLabel = radio.getAttribute('aria-label');
                if (ariaLabel) possibleLabels.push(ariaLabel);

                // 3. Associated label element
                if (radio.id) {
                    const labelElement = document.querySelector(`label[for="${CSS.escape(radio.id)}"]`);
                    if (labelElement) {
                        possibleLabels.push(labelElement.textContent.trim());
                    }
                }

                // 4. Parent label element
                const parentLabel = radio.closest('label');
                if (parentLabel) {
                    const clone = parentLabel.cloneNode(true);
                    const inputs = clone.querySelectorAll('input, textarea, select');
                    inputs.forEach(inp => inp.remove());
                    const text = clone.textContent.trim();
                    if (text) possibleLabels.push(text);
                }

                // 5. Next sibling text
                if (radio.nextSibling && radio.nextSibling.textContent) {
                    const text = radio.nextSibling.textContent.trim();
                    if (text) possibleLabels.push(text);
                }

                // 6. Parent element text
                if (radio.parentElement) {
                    const text = radio.parentElement.textContent.trim();
                    if (text) possibleLabels.push(text);
                }

                // Use fuzzy matching on all possible labels
                const bestMatch = matchOption(
                    possibleLabels.map((label, idx) => ({ label, value: label, index: idx })),
                    choice
                );

                if (bestMatch) {
                    if (radio.type === 'radio') {
                        radio.checked = true;
                    } else if (radio.getAttribute('role') === 'radio') {
                        radio.setAttribute('aria-checked', 'true');
                    }

                    tryClick(radio);
                    matched = true;
                }
            });

            return matched;
        };

        // Helper function for robust dropdown/select with fuzzy matching
        const selectDropdownOption = (field, value) => {
            const el = findElementWithFallback(field);
            if (!el) {
                return false;
            }

            // Handle standard <select> elements
            if (el.tagName === 'SELECT') {
                const options = Array.from(el.options);
                const optionsData = options.map((opt, idx) => ({
                    label: opt.text,
                    value: opt.value,
                    index: idx,
                    element: opt
                }));

                const matchedOption = matchOption(optionsData, value);

                if (matchedOption) {
                    el.value = matchedOption.value;
                    el.selectedIndex = matchedOption.index;
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    return true;
                } else {
                    return false;
                }
            }

            // Handle custom dropdown components (Material-UI, React Select, etc.)
            const role = el.getAttribute('role');
            const ariaHasPopup = el.getAttribute('aria-haspopup');

            if (role === 'combobox' || role === 'listbox' || ariaHasPopup === 'listbox' || ariaHasPopup === 'true') {

                // Try to click to open the dropdown
                tryClick(el);

                // Wait a bit for dropdown to open
                setTimeout(() => {
                    // Look for dropdown options (common selectors for popular libraries)
                    const optionSelectors = [
                        '[role="option"]',
                        '[role="menuitem"]',
                        '.MuiMenuItem-root',
                        '.ant-select-item',
                        '.select__option',
                        'li[data-value]',
                        '[data-option-index]'
                    ];

                    let options = [];
                    for (const selector of optionSelectors) {
                        options = Array.from(document.querySelectorAll(selector));
                        if (options.length > 0) break;
                    }

                    if (options.length > 0) {
                        const optionsData = options.map((opt, idx) => ({
                            label: opt.textContent.trim(),
                            value: opt.getAttribute('data-value') || opt.textContent.trim(),
                            index: idx,
                            element: opt
                        }));

                        const matchedOption = matchOption(optionsData, value);
                        if (matchedOption) {
                            tryClick(matchedOption.element);
                            return true;
                        }
                    }

                    return false;
                }, 100);

                return true;
            }

            return false;
        };

        // Track results
        const results = {
            successful: [],
            failed: [],
            total: drafts.length
        };

        // Fill each field with retry logic
        for (const draft of drafts) {
            const field = detectedFields.find(f => f.id === draft.id);
            if (!field) {
                results.failed.push({ label: draft.label, reason: 'Field not found in DOM' });
                continue;
            }

            // Wrap each field fill in retry logic
            const fillResult = await retryWithBackoff(async () => {
                try {
                    const fieldType = field.type?.toLowerCase() || '';

                    if (fieldType === 'radio' && field.options?.length > 0) {
                        const choice = typeof draft.value === 'string' ? draft.value : '';
                        return selectRadioOption(field, choice);
                    } else if (fieldType === 'checkbox' && field.options?.length > 0) {
                        const selections = Array.isArray(draft.value) ? draft.value : splitMultiAnswer(draft.value);
                        let allSuccess = true;
                        selections.forEach(selection => {
                            const matchedOption = matchOption(field.options, selection);
                            if (matchedOption) {
                                clickOption(matchedOption);
                            } else {
                                const otherOption = field.options.find(option => option.label.toLowerCase().includes('other'));
                                if (otherOption) {
                                    clickOption(otherOption);
                                    if (otherOption.otherInputSelector) {
                                        const otherInput = document.querySelector(otherOption.otherInputSelector);
                                        if (otherInput) {
                                            otherInput.value = selection;
                                            otherInput.dispatchEvent(new Event('input', { bubbles: true }));
                                        }
                                    }
                                } else {
                                    allSuccess = false;
                                }
                            }
                        });
                        return allSuccess;
                    } else if (fieldType === 'checkbox') {
                        const el = findElementWithFallback(field);
                        if (!el) {
                            throw new Error('Element not found');
                        }
                        const shouldCheck = ['true', 'yes', 'checked', '1', 'on'].includes(String(draft.value).toLowerCase());
                        el.checked = shouldCheck;
                        el.dispatchEvent(new Event('change', { bubbles: true }));
                        return true;
                    } else if (field.tagName === 'select' || fieldType === 'select') {
                        return selectDropdownOption(field, draft.value);
                    } else {
                        const el = findElementWithFallback(field);
                        if (!el) {
                            throw new Error('Element not found');
                        }
                        if (el.getAttribute('contenteditable') === 'true' || el.getAttribute('role') === 'textbox') {
                            // For contenteditable elements - use textContent to prevent XSS
                            el.textContent = draft.value;
                            el.dispatchEvent(new Event('input', { bubbles: true }));
                            el.dispatchEvent(new Event('blur', { bubbles: true }));
                        } else {
                            // For regular text inputs, textarea, etc.
                            el.value = draft.value;
                            el.dispatchEvent(new Event('input', { bubbles: true }));
                            el.dispatchEvent(new Event('change', { bubbles: true }));
                            el.dispatchEvent(new Event('blur', { bubbles: true }));
                        }

                        // Verify the value was set
                        await new Promise(resolve => setTimeout(resolve, 50));
                        const currentValue = el.value || el.textContent;
                        return currentValue === draft.value || currentValue.includes(draft.value);
                    }
                } catch (err) {
                    throw err;
                }
            }, field.label);

            if (fillResult.success) {
                results.successful.push({
                    label: field.label,
                    value: draft.value,
                    attempt: fillResult.attempt
                });
            } else {
                results.failed.push({
                    label: field.label,
                    value: draft.value,
                    reason: 'Max retries exceeded'
                });
            }

            // Update progress
            setFillStatus({
                successful: results.successful,
                failed: results.failed,
                total: results.total
            });
        }

        setBusy(false);

        // Show completion summary
        if (results.failed.length === 0) {
            // Full success - show success message and reset
            setError(null);
            setFillStatus({
                successful: results.successful,
                failed: [],
                total: results.total,
                completed: true
            });

            // Keep user in review view with success message
            setTimeout(() => {
                setFillStatus(null);
            }, 5000);
        } else {
            // Partial or full failure - keep user in review view with error details
            setError(`Fill incomplete: ${results.successful.length}/${results.total} fields filled successfully. ${results.failed.length} field(s) failed.`);
            setFillStatus({
                successful: results.successful,
                failed: results.failed,
                total: results.total,
                completed: true
            });
            // Don't clear context/sources - allow user to retry
        }
    };


    return (
        <div className="populate-content font-sans p-6">
            <header className="flex justify-between items-center mb-8">
                <h1 className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--color-text-primary)' }}>Populate</h1>
                <div className="flex gap-3">
                    <button onClick={() => setView('setup')} className="transition-colors" style={{ color: 'var(--color-text-secondary)' }}>⚙️</button>
                    <button onClick={() => window.dispatchEvent(new CustomEvent('POPULATE_CLOSE'))} className="transition-colors" style={{ color: 'var(--color-text-secondary)' }}>✕</button>
                </div>
            </header>

            <AnimatePresence mode="wait">
                {view === 'setup' && (
                    <motion.div
                        key="setup"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                    >
                        <h2 className="text-lg font-medium mb-6">Settings</h2>

                        {/* Theme Switcher */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium mb-3" style={{ color: 'var(--color-text-secondary)' }}>Appearance</label>
                            <div className="flex gap-3">
                                <button
                                    onClick={toggleTheme}
                                    className="btn-secondary flex-1 flex items-center justify-center gap-2"
                                >
                                    {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
                                </button>
                            </div>
                            <p className="text-xs mt-2" style={{ color: 'var(--color-text-tertiary)' }}>
                                Current: {theme === 'light' ? 'Soft Grey' : 'Zinc Minimal'}
                            </p>
                        </div>

                        {/* LLM Provider */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium mb-3" style={{ color: 'var(--color-text-secondary)' }}>LLM Provider</label>
                            <select
                                value={config.provider}
                                onChange={e => setConfig({ ...config, provider: e.target.value })}
                                className="input-field w-full"
                            >
                                <option value="gemini">Gemini 1.5 Flash</option>
                                <option value="anthropic">Claude 3.5 Sonnet</option>
                                <option value="openai">GPT-4o</option>
                            </select>
                        </div>

                        {/* API Key */}
                        <div className="mb-6">
                            <label className="block text-sm font-medium mb-3" style={{ color: 'var(--color-text-secondary)' }}>API Key</label>
                            <input
                                type="password"
                                placeholder="Enter your API key"
                                value={config.apiKey}
                                onChange={e => setConfig({ ...config, apiKey: e.target.value })}
                                className="input-field w-full"
                            />
                        </div>

                        <button
                            onClick={async () => {
                                await PopulateStorage.setConfig(config);
                                setView('input');
                            }}
                            className="btn-primary w-full"
                        >
                            Save Settings
                        </button>
                    </motion.div>
                )}

                {view === 'input' && (
                    <motion.div
                        key="input"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-4"
                    >
                        {/* Audio context indicator */}
                        {audioContext && (
                            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="text-blue-400 text-sm">🎤</span>
                                        <div className="text-blue-400 text-xs font-medium">Voice recording attached</div>
                                    </div>
                                    <button
                                        onClick={() => setAudioContext(null)}
                                        className="text-blue-400/60 hover:text-blue-400 text-xs"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Error display */}
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
                                {error}
                            </div>
                        )}

                        <div
                            onDrop={handleFileDrop}
                            onDragOver={e => e.preventDefault()}
                            className="drop-zone group cursor-pointer"
                        >
                            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">📄</div>
                            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Drag CSV, XLSX or drop files here</p>
                            {sources.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2 justify-center">
                                    {sources.map((s, i) => (
                                        <span key={i} className="tag">
                                            {s.name} {s.headings?.length > 0 ? `(${s.headings.length} cols)` : ''}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {isNotion && (
                            <button
                                onClick={handlePullNotion}
                                disabled={busy}
                                className="w-full btn-primary flex items-center justify-center gap-2"
                            >
                                {busy ? 'Scanning...' : '✨ Pull from Notion Database'}
                            </button>
                        )}

                        {/* Text Blocks */}
                        <div className="space-y-3">
                            {textBlocks.map((block, index) => (
                                <div key={block.id} className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            placeholder={`Block ${index + 1} Label (e.g., Resume, Cover Letter)`}
                                            value={block.label}
                                            onChange={e => updateTextBlock(block.id, 'label', e.target.value)}
                                            className="input-field flex-1 text-sm"
                                            style={{ fontSize: '13px', padding: '8px 12px' }}
                                        />
                                        {textBlocks.length > 1 && (
                                            <button
                                                onClick={() => deleteTextBlock(block.id)}
                                                className="px-3 py-2 rounded-lg transition-colors hover:bg-red-500/10"
                                                style={{ color: 'var(--color-text-tertiary)' }}
                                                title="Delete block"
                                            >
                                                ✕
                                            </button>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <textarea
                                            placeholder="Paste text, add context, or use voice..."
                                            value={block.content}
                                            onChange={e => updateTextBlock(block.id, 'content', e.target.value)}
                                            className="input-field w-full pr-14 h-28 resize-none"
                                        />
                                        {/* Voice button - only show on first block or active block */}
                                        {index === 0 && (
                                            <button
                                                onClick={toggleVoiceRecording}
                                                className={`btn-voice absolute right-3 bottom-3 ${isRecording ? 'recording' : ''}`}
                                                title={isRecording ? 'Stop recording' : 'Start voice input'}
                                            >
                                                {isRecording ? (
                                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                                        <rect x="6" y="6" width="12" height="12" rx="2" />
                                                    </svg>
                                                ) : (
                                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
                                                        <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                                                        <line x1="12" x2="12" y1="19" y2="22"/>
                                                    </svg>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {/* Add Another Block Button */}
                            <button
                                onClick={addTextBlock}
                                className="w-full py-3 rounded-xl border-2 border-dashed transition-all hover:border-solid"
                                style={{
                                    borderColor: 'var(--color-border)',
                                    color: 'var(--color-text-secondary)',
                                    backgroundColor: 'transparent'
                                }}
                            >
                                + Add Another Block
                            </button>
                        </div>

                        {/* Recording indicator */}
                        {isRecording && (
                            <div className="flex items-center gap-2 text-red-400 text-xs">
                                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                                Listening... speak now
                            </div>
                        )}

                        {/* Processing indicator */}
                        {isProcessingAudio && (
                            <div className="flex items-center gap-2 text-blue-400 text-xs">
                                <div className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                                Processing with LLM...
                            </div>
                        )}

                        <button
                            onClick={handleAnalyze}
                            disabled={!context && sources.length === 0 && !textBlocks.some(block => block.content.trim())}
                            className="btn-primary w-full py-4 text-lg"
                        >
                            Generate Mappings
                        </button>
                    </motion.div>
                )}

                {view === 'loading' && (
                    <motion.div
                        key="loading"
                        className="flex flex-col items-center justify-center py-20"
                    >
                        <div className="spinner" />
                        <p className="mt-6 animate-pulse" style={{ color: 'var(--color-text-secondary)' }}>Scanning fields & synthesizing data...</p>
                    </motion.div>
                )}

                {view === 'review' && (
                    <motion.div key="review">
                        {/* Success/Error Summary */}
                        {fillStatus?.completed && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`mb-6 p-4 rounded-xl border ${
                                    fillStatus.failed.length === 0
                                        ? 'bg-green-500/10 border-green-500/30'
                                        : 'bg-yellow-500/10 border-yellow-500/30'
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    <div className="text-2xl">
                                        {fillStatus.failed.length === 0 ? '✓' : '⚠'}
                                    </div>
                                    <div className="flex-1">
                                        <div className={`font-semibold mb-1 ${
                                            fillStatus.failed.length === 0 ? 'text-green-400' : 'text-yellow-400'
                                        }`}>
                                            {fillStatus.failed.length === 0
                                                ? 'All Fields Filled Successfully!'
                                                : 'Form Partially Filled'}
                                        </div>
                                        <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                                            {fillStatus.successful.length} of {fillStatus.total} fields completed
                                        </div>
                                        {fillStatus.failed.length > 0 && (
                                            <div className="mt-2 space-y-1">
                                                <div className="text-xs font-semibold" style={{ color: 'var(--color-text-tertiary)' }}>
                                                    Failed fields:
                                                </div>
                                                {fillStatus.failed.map((fail, idx) => (
                                                    <div key={idx} className="text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
                                                        • {fail.label} - {fail.reason}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {fillStatus.failed.length === 0 && (
                                    <button
                                        onClick={() => {
                                            setFillStatus(null);
                                            setView('input');
                                            setContext('');
                                            setTextBlocks([{ id: 1, label: 'Main Context', content: '' }]);
                                            setNextBlockId(2);
                                            setSources([]);
                                            setDrafts([]);
                                        }}
                                        className="mt-3 btn-primary w-full py-2 text-sm"
                                    >
                                        Start New Form
                                    </button>
                                )}
                            </motion.div>
                        )}

                        {/* Validation Warning */}
                        {fieldValidation?.changed && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mb-6 p-4 rounded-xl border bg-red-500/10 border-red-500/30"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="text-2xl">⚠️</div>
                                    <div className="flex-1">
                                        <div className="font-semibold mb-1 text-red-400">
                                            DOM Changed - Re-scan Required
                                        </div>
                                        <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                                            {fieldValidation.stale.length} field(s) no longer found in the page.
                                        </div>
                                        <button
                                            onClick={async () => {
                                                setView('loading');
                                                const fields = scanFormSchema();
                                                setDetectedFields(fields);
                                                setFieldValidation(null);
                                                setView('review');
                                            }}
                                            className="mt-3 btn-secondary w-full py-2 text-sm"
                                        >
                                            Re-scan Form
                                        </button>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        <h2 className="text-lg font-medium mb-6 flex justify-between items-center" style={{ color: 'var(--color-text-primary)' }}>
                            Review Drafts
                            <span className="text-xs font-normal" style={{ color: 'var(--color-text-tertiary)' }}>{drafts.length} fields matched</span>
                        </h2>
                        <div className="max-h-[400px] overflow-y-auto pr-2 space-y-6">
                            <section>
                                <div className="review-section-title">
                                    <div className="review-section-icon">
                                        <Type size={12} />
                                    </div>
                                    <span>Text answers</span>
                                </div>
                                <div className="review-grid">
                                    {drafts.filter(d => !isChoiceType(d.fieldType)).map((d, i) => {
                                        const isLowConfidence = d.confidence < 70;
                                        const isSuccessful = fillStatus?.successful.some(s => s.label === d.label);
                                        const isFailed = fillStatus?.failed.some(f => f.label === d.label);

                                        return (
                                            <motion.div
                                                key={`text-${i}`}
                                                className={`review-card ${isLowConfidence ? 'border-yellow-500/30' : ''} ${isSuccessful ? 'border-green-500/30 bg-green-500/5' : ''} ${isFailed ? 'border-red-500/30 bg-red-500/5' : ''}`}
                                                whileHover={{ scale: 1.01 }}
                                            >
                                                <div className="review-card-header">
                                                    <div className="flex items-center gap-2">
                                                        <span className="review-label">{d.label}</span>
                                                        {isLowConfidence && !isSuccessful && !isFailed && (
                                                            <span className="text-yellow-400 text-xs" title={`Confidence: ${d.confidence}%`}>
                                                                ⚠️
                                                            </span>
                                                        )}
                                                        {isSuccessful && (
                                                            <span className="text-green-400 text-xs" title="Successfully filled">
                                                                ✓
                                                            </span>
                                                        )}
                                                        {isFailed && (
                                                            <span className="text-red-400 text-xs" title="Failed to fill">
                                                                ✗
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="review-pill">Text</span>
                                                </div>
                                                {isLowConfidence && !isSuccessful && !isFailed && (
                                                    <div className="text-xs text-yellow-400 mb-2 flex items-center gap-1">
                                                        <span>⚠️</span>
                                                        <span>Low confidence ({d.confidence}%) - Please verify</span>
                                                    </div>
                                                )}
                                                <textarea
                                                    value={Array.isArray(d.value) ? d.value.join(', ') : d.value}
                                                    onChange={e => {
                                                        const next = [...drafts];
                                                        const index = drafts.indexOf(d);
                                                        next[index].value = e.target.value;
                                                        setDrafts(next);
                                                    }}
                                                    className="review-input"
                                                    disabled={isSuccessful}
                                                />
                                                <div className="review-source flex items-center justify-between">
                                                    <span>Source: {d.source}</span>
                                                    {d.confidence && (
                                                        <span className="text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
                                                            {d.confidence}% confident
                                                        </span>
                                                    )}
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            </section>

                            <section>
                                <div className="review-section-title">
                                    <div className="review-section-icon">
                                        <CheckSquare2 size={12} />
                                    </div>
                                    <span>Clicking answers</span>
                                </div>
                                <div className="review-grid">
                                    {drafts.filter(d => isChoiceType(d.fieldType)).map((d, i) => {
                                        const isLowConfidence = d.confidence < 70;
                                        const isSuccessful = fillStatus?.successful.some(s => s.label === d.label);
                                        const isFailed = fillStatus?.failed.some(f => f.label === d.label);

                                        return (
                                            <motion.div
                                                key={`choice-${i}`}
                                                className={`review-card ${isLowConfidence ? 'border-yellow-500/30' : ''} ${isSuccessful ? 'border-green-500/30 bg-green-500/5' : ''} ${isFailed ? 'border-red-500/30 bg-red-500/5' : ''}`}
                                                whileHover={{ scale: 1.01 }}
                                            >
                                                <div className="review-card-header">
                                                    <div className="flex items-center gap-2">
                                                        <span className="review-label">{d.label}</span>
                                                        {isLowConfidence && !isSuccessful && !isFailed && (
                                                            <span className="text-yellow-400 text-xs" title={`Confidence: ${d.confidence}%`}>
                                                                ⚠️
                                                            </span>
                                                        )}
                                                        {isSuccessful && (
                                                            <span className="text-green-400 text-xs" title="Successfully filled">
                                                                ✓
                                                            </span>
                                                        )}
                                                        {isFailed && (
                                                            <span className="text-red-400 text-xs" title="Failed to fill">
                                                                ✗
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="review-pill">
                                                        {d.fieldType === 'checkbox' ? 'Multi' : 'Single'}
                                                    </span>
                                                </div>
                                                {isLowConfidence && !isSuccessful && !isFailed && (
                                                    <div className="text-xs text-yellow-400 mb-2 flex items-center gap-1">
                                                        <span>⚠️</span>
                                                        <span>Low confidence ({d.confidence}%) - Please verify</span>
                                                    </div>
                                                )}
                                                <input
                                                    type="text"
                                                    value={Array.isArray(d.value) ? d.value.join(', ') : d.value}
                                                    onChange={e => {
                                                        const next = [...drafts];
                                                        const index = drafts.indexOf(d);
                                                        next[index].value = e.target.value;
                                                        setDrafts(next);
                                                    }}
                                                    className="review-input"
                                                    placeholder="Type option label(s)"
                                                    disabled={isSuccessful}
                                                />
                                                <div className="review-source flex items-center justify-between">
                                                    <span>Source: {d.source}</span>
                                                    {d.confidence && (
                                                        <span className="text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
                                                            {d.confidence}% confident
                                                        </span>
                                                    )}
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </div>
                            </section>
                        </div>
                        <div className="mt-8 space-y-3">
                            {/* Low confidence warning summary */}
                            {drafts.filter(d => d.confidence < 70).length > 0 && !fillStatus?.completed && (
                                <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-xs">
                                    <div className="flex items-center gap-2 text-yellow-400 font-semibold mb-1">
                                        <span>⚠️</span>
                                        <span>Review Required</span>
                                    </div>
                                    <div style={{ color: 'var(--color-text-secondary)' }}>
                                        {drafts.filter(d => d.confidence < 70).length} field(s) have low confidence. Please review before filling.
                                    </div>
                                </div>
                            )}

                            {/* Verify mode button */}
                            {!fillStatus?.completed && (
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleVerify}
                                        className="btn-secondary flex-1 py-3 text-sm flex items-center justify-center gap-2"
                                        disabled={verifyMode}
                                    >
                                        {verifyMode ? (
                                            <>
                                                <span className="animate-pulse">👁️</span>
                                                <span>Highlighting...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>👁️</span>
                                                <span>Preview Fields</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        onClick={() => handleFill(false)}
                                        className="btn-primary flex-1 py-3 text-sm"
                                        disabled={busy}
                                    >
                                        {busy ? 'Filling...' : 'Fill All Fields'}
                                    </button>
                                </div>
                            )}

                            {/* Retry button for failed fills */}
                            {fillStatus?.completed && fillStatus.failed.length > 0 && (
                                <button
                                    onClick={() => {
                                        // Reset fill status and retry
                                        setFillStatus(null);
                                        handleFill(true);
                                    }}
                                    className="btn-primary w-full py-3 text-sm"
                                >
                                    Retry Failed Fields ({fillStatus.failed.length})
                                </button>
                            )}

                            <button
                                onClick={() => {
                                    setView('input');
                                    setFillStatus(null);
                                    setFieldValidation(null);
                                }}
                                className="w-full text-center text-xs transition-colors"
                                style={{ color: 'var(--color-text-tertiary)' }}
                            >
                                {fillStatus?.completed && fillStatus.failed.length === 0 ? 'Start Over' : 'Cancel & Edit Context'}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default App;
