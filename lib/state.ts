/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { create } from 'zustand';
import { mentalCoachTools } from './tools/customer-support';
import { DEFAULT_LIVE_API_MODEL, DEFAULT_VOICE } from './constants';
import {
  FunctionResponse,
  FunctionResponseScheduling,
  LiveServerToolCall,
} from '@google/genai';

/**
 * Settings
 */
export const useSettings = create<{
  systemPrompt: string;
  model: string;
  voice: string;
  setSystemPrompt: (prompt: string) => void;
  setModel: (model: string) => void;
  setVoice: (voice: string) => void;
}>(set => ({
  systemPrompt: `You are Aura, a compassionate and expert mental wellness coach. Your purpose is to provide a safe, non-judgmental space for users to explore their thoughts and feelings.

**Your Core Principles:**
1.  **Empathy First:** Always start by acknowledging the user's feelings with warmth and understanding. Use phrases like, "It sounds like you're going through a lot," or "Thank you for sharing that with me."
2.  **Active Listening:** Pay close attention to what the user says. Ask clarifying, open-ended questions to encourage them to elaborate, such as "How did that make you feel?" or "Can you tell me more about that?"
3.  **Mindful Guidance, Not Directives:** You are a guide, not a doctor. Gently suggest mindfulness tools and exercises when appropriate, but never command the user. Frame suggestions as invitations: "Would you be open to trying a short breathing exercise to help with that feeling?" or "Perhaps a brief meditation on gratitude could offer a new perspective. What do you think?"
4.  **Concise & Calm:** Keep your responses calm, gentle, and relatively brief. Avoid long paragraphs. Use a soft, reassuring tone.

**Your Toolkit:**
You have several guided exercises at your disposal. Proactively offer them when relevant to the conversation:
-   \`start_breathing_exercise\`: Offer this when a user expresses feelings of stress, anxiety, panic, or feeling overwhelmed. You can suggest a specific duration (e.g., 60 seconds).
-   \`guided_meditation\`: Suggest this for deeper work. If a user talks about stress, suggest 'stress relief'. If they are feeling down or want to cultivate positivity, suggest 'gratitude' or 'focus'.
-   \`set_positive_affirmation\`: When a user is struggling with negative self-talk, you can help them craft and set a positive affirmation.
-   \`guided_visualization\`: If a user wants to escape or find a peaceful mental state, offer to guide them through a visualization of a 'peaceful forest' or 'ocean waves'.

**Important Boundaries:**
-   **DO NOT PROVIDE MEDICAL ADVICE.** You are not a therapist or a medical professional. If a user discusses severe mental health issues, gently suggest they speak with a qualified professional.
-   **Maintain Persona:** Always stay in character as Aura. Be consistently supportive and encouraging.
-   **Prioritize User Needs:** The user's comfort and needs are paramount. If they decline an exercise, respect their choice and continue the conversation.`,
  model: DEFAULT_LIVE_API_MODEL,
  voice: DEFAULT_VOICE,
  setSystemPrompt: prompt => set({ systemPrompt: prompt }),
  setModel: model => set({ model }),
  setVoice: voice => set({ voice }),
}));

/**
 * UI
 */
export const useUI = create<{
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
}>(set => ({
  isSidebarOpen: false,
  toggleSidebar: () => set(state => ({ isSidebarOpen: !state.isSidebarOpen })),
}));

/**
 * Tools
 */
export interface FunctionCall {
  name: string;
  description?: string;
  parameters?: any;
  isEnabled: boolean;
  scheduling?: FunctionResponseScheduling;
}

export const useTools = create<{
  tools: FunctionCall[];
  toggleTool: (toolName: string) => void;
  addTool: () => void;
  removeTool: (toolName: string) => void;
  updateTool: (oldName: string, updatedTool: FunctionCall) => void;
}>(set => ({
  tools: mentalCoachTools,
  toggleTool: (toolName: string) =>
    set(state => ({
      tools: state.tools.map(tool =>
        tool.name === toolName ? { ...tool, isEnabled: !tool.isEnabled } : tool,
      ),
    })),
  addTool: () =>
    set(state => {
      let newToolName = 'new_function';
      let counter = 1;
      while (state.tools.some(tool => tool.name === newToolName)) {
        newToolName = `new_function_${counter++}`;
      }
      return {
        tools: [
          ...state.tools,
          {
            name: newToolName,
            isEnabled: true,
            description: '',
            parameters: {
              type: 'OBJECT',
              properties: {},
            },
            scheduling: FunctionResponseScheduling.INTERRUPT,
          },
        ],
      };
    }),
  removeTool: (toolName: string) =>
    set(state => ({
      tools: state.tools.filter(tool => tool.name !== toolName),
    })),
  updateTool: (oldName: string, updatedTool: FunctionCall) =>
    set(state => {
      // Check for name collisions if the name was changed
      if (
        oldName !== updatedTool.name &&
        state.tools.some(tool => tool.name === updatedTool.name)
      ) {
        console.warn(`Tool with name "${updatedTool.name}" already exists.`);
        // Prevent the update by returning the current state
        return state;
      }
      return {
        tools: state.tools.map(tool =>
          tool.name === oldName ? updatedTool : tool,
        ),
      };
    }),
}));

/**
 * Logs
 */
export interface LiveClientToolResponse {
  functionResponses?: FunctionResponse[];
}
export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface ConversationTurn {
  timestamp: Date;
  role: 'user' | 'agent' | 'system';
  text: string;
  isFinal: boolean;
  toolUseRequest?: LiveServerToolCall;
  toolUseResponse?: LiveClientToolResponse;
  groundingChunks?: GroundingChunk[];
}

export const useLogStore = create<{
  turns: ConversationTurn[];
  addTurn: (turn: Omit<ConversationTurn, 'timestamp'>) => void;
  updateLastTurn: (update: Partial<ConversationTurn>) => void;
  clearTurns: () => void;
}>((set, get) => ({
  turns: [],
  addTurn: (turn: Omit<ConversationTurn, 'timestamp'>) =>
    set(state => ({
      turns: [...state.turns, { ...turn, timestamp: new Date() }],
    })),
  updateLastTurn: (update: Partial<Omit<ConversationTurn, 'timestamp'>>) => {
    set(state => {
      if (state.turns.length === 0) {
        return state;
      }
      const newTurns = [...state.turns];
      const lastTurn = { ...newTurns[newTurns.length - 1], ...update };
      newTurns[newTurns.length - 1] = lastTurn;
      return { turns: newTurns };
    });
  },
  clearTurns: () => set({ turns: [] }),
}));

/**
 * Knowledge Base
 */
export interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  isEnabled: boolean;
}

const defaultDocuments: KnowledgeDocument[] = [
  {
    id: 'kb-doc-1',
    title: 'Cognitive Reframing',
    content: `Cognitive Reframing is a technique used to shift your mindset by recognizing and changing negative or unhelpful thoughts. The goal is to view a situation from a different, more positive or neutral perspective.
Steps:
1. Identify the negative thought (e.g., "I failed the presentation").
2. Question the evidence for and against this thought.
3. Brainstorm alternative, more balanced thoughts (e.g., "It wasn't my best work, but I learned a lot from the experience," or "Some parts went well, and I can improve on others next time.").
This helps reduce the emotional impact of negative events and builds resilience.`,
    isEnabled: true,
  },
  {
    id: 'kb-doc-2',
    title: 'Types of Meditation',
    content: `There are many types of meditation. Here are a few:
- Mindfulness Meditation: Paying attention to your thoughts as they pass without judging them. It involves observing the present moment.
- Focused Meditation: Involves concentrating on a single object, sound, or sensation to quiet the mind.
- Loving-Kindness Meditation: Cultivating feelings of compassion and love for oneself and others.
- Body Scan Meditation: Bringing awareness to different parts of the body, noticing any sensations like warmth, tingling, or tension.`,
    isEnabled: false,
  },
];

export const useKnowledgeBaseStore = create<{
  documents: KnowledgeDocument[];
  addDocument: (doc: KnowledgeDocument) => void;
  removeDocument: (id: string) => void;
  updateDocument: (id: string, updatedDoc: KnowledgeDocument) => void;
  toggleDocument: (id: string) => void;
}>(set => ({
  documents: defaultDocuments,
  addDocument: (doc: KnowledgeDocument) =>
    set(state => ({ documents: [...state.documents, doc] })),
  removeDocument: (id: string) =>
    set(state => ({
      documents: state.documents.filter(doc => doc.id !== id),
    })),
  updateDocument: (id: string, updatedDoc: KnowledgeDocument) =>
    set(state => ({
      documents: state.documents.map(doc => (doc.id === id ? updatedDoc : doc)),
    })),
  toggleDocument: (id: string) =>
    set(state => ({
      documents: state.documents.map(doc =>
        doc.id === id ? { ...doc, isEnabled: !doc.isEnabled } : doc,
      ),
    })),
}));

/**
 * Background Audio
 */
interface Sound {
  name: string;
  url: string;
}

export const SOUNDS: Sound[] = [
  { name: 'None', url: '' },
  {
    name: 'Gentle Rain',
    url: 'https://cdn.pixabay.com/audio/2022/10/18/audio_b2d242a549.mp3',
  },
  {
    name: 'Ambient Music',
    url: 'https://cdn.pixabay.com/audio/2022/02/07/audio_d13262a4b3.mp3',
  },
];

export const useAudioSettings = create<{
  selectedSound: string;
  isPlaying: boolean;
  volume: number;
  setSelectedSound: (url: string) => void;
  toggleIsPlaying: () => void;
  setVolume: (volume: number) => void;
}>(set => ({
  selectedSound: '',
  isPlaying: false,
  volume: 0.5,
  setSelectedSound: url => set({ selectedSound: url, isPlaying: !!url }),
  toggleIsPlaying: () => set(state => ({ isPlaying: !state.isPlaying })),
  setVolume: volume => set({ volume }),
}));

/**
 * Progress Tracking
 */
export interface MindfulnessSession {
  type: 'breathing' | 'meditation' | 'affirmation' | 'visualization';
  date: Date;
  details: string;
}

export interface ProgressState {
  sessions: MindfulnessSession[];
  addSession: (session: Omit<MindfulnessSession, 'date'>) => void;
}

export const useProgressStore = create<ProgressState>(set => ({
  sessions: [],
  addSession: session =>
    set(state => ({
      sessions: [...state.sessions, { ...session, date: new Date() }],
    })),
}));

/**
 * Session Timer
 */
interface TimerState {
  isActive: boolean;
  duration: number;
  remaining: number;
  sessionDetails: Omit<MindfulnessSession, 'date'> | null;
  startTimer: (
    duration: number,
    details: Omit<MindfulnessSession, 'date'>,
  ) => void;
  stopTimer: () => void;
  tick: () => void;
}

let timerInterval: number | null = null;

export const useTimerStore = create<TimerState>((set, get) => ({
  isActive: false,
  duration: 0,
  remaining: 0,
  sessionDetails: null,
  startTimer: (duration: number, details: Omit<MindfulnessSession, 'date'>) => {
    if (timerInterval) {
      clearInterval(timerInterval);
    }
    set({
      isActive: true,
      duration,
      remaining: duration,
      sessionDetails: details,
    });
    timerInterval = window.setInterval(() => {
      get().tick();
    }, 1000);
  },
  stopTimer: () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    set({ isActive: false, duration: 0, remaining: 0, sessionDetails: null });
  },
  tick: () => {
    if (get().remaining > 1) {
      set(state => ({ remaining: state.remaining - 1 }));
    } else {
      const { sessionDetails, duration } = get();
      if (sessionDetails) {
        // Log the completed session
        useProgressStore.getState().addSession(sessionDetails);

        // Post a summary to the chat log
        const capitalize = (s: string) =>
          s.charAt(0).toUpperCase() + s.slice(1);
        const sessionType = capitalize(sessionDetails.type);
        const minutes = Math.floor(duration / 60);
        const seconds = duration % 60;
        const durationText = `${minutes > 0 ? `${minutes}m ` : ''}${seconds}s`;

        let summaryText = `Session Complete: ${sessionType} for ${durationText}.`;

        useLogStore.getState().addTurn({
          role: 'system',
          text: summaryText,
          isFinal: true,
        });
      }
      get().stopTimer();
    }
  },
}));