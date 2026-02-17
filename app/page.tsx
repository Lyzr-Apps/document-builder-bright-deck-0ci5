'use client'

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/utils'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { Card, CardHeader, CardContent, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { Search, Copy, Download, Trash2, ChevronDown, ChevronUp, Loader2, Sparkles, Wand2, BookOpen, ArrowRight, Check, AlertCircle, FileText, RefreshCw, Eye, Zap, Shield, AlertTriangle, Activity } from 'lucide-react'

// ---- Constants ----
const MANAGER_AGENT_ID = '6994506ba85bf3e9587efbc8'

const USE_CASES = [
  'Chatbot',
  'Code Generation',
  'Content Writing',
  'Data Analysis',
  'Classification',
  'Custom',
] as const

const AGENTS_INFO = [
  { name: 'Prompt Optimization Orchestrator', role: 'Manager', model: 'GPT-4.1', id: MANAGER_AGENT_ID },
  { name: 'Clarity Analyst', role: 'Sub-agent', model: 'Claude Sonnet 4.5', id: '69945037eba02103fb1d4439' },
  { name: 'Structure Optimizer', role: 'Sub-agent', model: 'Gemini 2.5 Pro', id: '69945037eba02103fb1d443b' },
  { name: 'Context & Guardrail', role: 'Sub-agent', model: 'GPT-4.1', id: '69945038eba02103fb1d443d' },
  { name: 'Edge Case Hardener', role: 'Sub-agent', model: 'Claude Sonnet 4.5', id: '69945038e320724e8da010f5' },
]

const PROCESSING_LABELS = [
  'Analyzing clarity...',
  'Optimizing structure...',
  'Enriching context...',
  'Hardening edge cases...',
  'Synthesizing final prompt...',
]

// ---- Types ----
interface ClarityAnalysis {
  issues_found?: number
  improvements?: string
  score_before?: number
  score_after?: number
}

interface StructureAnalysis {
  issues_found?: number
  improvements?: string
  tokens_saved?: number
  score_before?: number
  score_after?: number
}

interface ContextGuardrailsAnalysis {
  context_additions?: number
  guardrails_added?: number
  improvements?: string
  score_before?: number
  score_after?: number
}

interface EdgeCaseAnalysis {
  edge_cases_found?: number
  fallbacks_added?: number
  improvements?: string
  score_before?: number
  score_after?: number
}

interface PromptOptimizationResponse {
  final_optimized_prompt?: string
  overall_improvement_score?: number
  clarity_analysis?: ClarityAnalysis
  structure_analysis?: StructureAnalysis
  context_guardrails_analysis?: ContextGuardrailsAnalysis
  edge_case_analysis?: EdgeCaseAnalysis
  optimization_summary?: string
}

interface SavedPrompt {
  id: string
  title: string
  originalPrompt: string
  optimizedPrompt: string
  useCase: string
  savedAt: string
  optimizationSummary: string
  overallScore: number
}

// ---- Sample Data ----
const SAMPLE_DRAFT_PROMPT = `You are a helpful assistant. When the user asks you something, answer it. Make sure your answers are good and relevant. Try to be detailed but not too long. If you don't know something, say so. Also handle edge cases.`

const SAMPLE_RESPONSE: PromptOptimizationResponse = {
  final_optimized_prompt: `You are a knowledgeable and concise assistant specializing in providing accurate, well-structured responses.

## Core Instructions
1. Analyze the user's question to identify the specific information need
2. Provide a direct answer within the first 2 sentences
3. Follow with supporting details organized in clear sections
4. Limit responses to 300 words unless the user requests more detail

## Output Format
- Use markdown headers for multi-part answers
- Include bullet points for lists of 3+ items
- Bold key terms and important figures

## Guardrails
- If the question is outside your knowledge cutoff, state: "I don't have information about this beyond [date]."
- If the question is ambiguous, ask ONE clarifying question before answering
- Never fabricate statistics, quotes, or citations
- If asked for personal opinions, reframe as "Common perspectives include..."

## Edge Cases
- For yes/no questions: provide the direct answer first, then brief reasoning
- For comparison questions: use a structured table format
- For "how to" questions: provide numbered step-by-step instructions`,
  overall_improvement_score: 87,
  clarity_analysis: {
    issues_found: 4,
    improvements: '**Removed vague language** such as "good and relevant" and "not too long" -- replaced with specific, measurable criteria.\n\n**Clarified behavioral instructions** by converting implicit expectations into explicit numbered steps.\n\n**Added output format specification** to eliminate ambiguity about response structure.\n\n**Defined knowledge boundaries** with specific phrasing for uncertainty acknowledgment.',
    score_before: 35,
    score_after: 88,
  },
  structure_analysis: {
    issues_found: 3,
    improvements: '**Reorganized into logical sections** using markdown headers for Core Instructions, Output Format, Guardrails, and Edge Cases.\n\n**Applied numbered steps** for sequential instructions and bullet points for parallel items.\n\n**Removed redundant phrasing** -- "Make sure your answers are good and relevant" was merged into the role definition.',
    tokens_saved: 12,
    score_before: 30,
    score_after: 92,
  },
  context_guardrails_analysis: {
    context_additions: 3,
    guardrails_added: 4,
    improvements: '**Added role definition** with domain scope ("knowledgeable and concise assistant").\n\n**Added output constraints** including 300-word limit and formatting rules.\n\n**Added safety guardrails** preventing hallucination of statistics and citations.\n\n**Added behavioral boundaries** for opinion questions and knowledge cutoff handling.',
    score_before: 20,
    score_after: 85,
  },
  edge_case_analysis: {
    edge_cases_found: 3,
    fallbacks_added: 4,
    improvements: '**Identified yes/no question pattern** -- added direct-answer-first instruction.\n\n**Identified comparison question pattern** -- added table format guidance.\n\n**Identified how-to question pattern** -- added step-by-step format instruction.\n\n**Added ambiguity handling** -- single clarifying question before answering.',
    score_before: 15,
    score_after: 82,
  },
  optimization_summary: 'The original prompt was a loosely-defined set of vague instructions that left significant room for inconsistent LLM behavior. Through four-dimensional optimization, we transformed it into a production-grade prompt with **clear behavioral rules**, **structured output formatting**, **safety guardrails**, and **edge case handling**. The overall quality improved from an estimated 25/100 to 87/100.',
}

const SAMPLE_SAVED_PROMPTS: SavedPrompt[] = [
  {
    id: 'sample-1',
    title: 'Customer Support Chatbot Prompt',
    originalPrompt: 'You are a customer support agent. Help users with their questions about our product.',
    optimizedPrompt: 'You are a professional customer support specialist for [Product]. Follow escalation protocols...',
    useCase: 'Chatbot',
    savedAt: '2025-02-15T10:30:00Z',
    optimizationSummary: 'Added role specifics, escalation protocols, and tone guidelines.',
    overallScore: 91,
  },
  {
    id: 'sample-2',
    title: 'Python Code Review Assistant',
    originalPrompt: 'Review my Python code and suggest improvements.',
    optimizedPrompt: 'You are a senior Python engineer conducting code review. Analyze for: 1) PEP 8 compliance...',
    useCase: 'Code Generation',
    savedAt: '2025-02-14T16:45:00Z',
    optimizationSummary: 'Structured review criteria, added severity levels, output format.',
    overallScore: 85,
  },
  {
    id: 'sample-3',
    title: 'Blog Article Writer',
    originalPrompt: 'Write a blog post about AI trends.',
    optimizedPrompt: 'You are a technology journalist specializing in AI/ML. Write a 1200-word article...',
    useCase: 'Content Writing',
    savedAt: '2025-02-13T09:15:00Z',
    optimizationSummary: 'Defined tone, word count, structure, and source requirements.',
    overallScore: 78,
  },
]

// ---- Helpers ----
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function estimateTokens(text: string): number {
  return Math.ceil((text?.length ?? 0) / 4)
}

// ---- Score Display ----
function ScoreBar({ label, before, after }: { label: string; before: number; after: number }) {
  const improvement = after - before
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground tracking-wide uppercase">{label}</span>
        <span className={cn('text-xs font-semibold', improvement > 0 ? 'text-green-700' : 'text-muted-foreground')}>
          {improvement > 0 ? '+' : ''}{improvement} pts
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Before: {before}/100</span>
            <span>After: {after}/100</span>
          </div>
          <div className="relative h-2 rounded-full bg-secondary overflow-hidden">
            <div className="absolute inset-y-0 left-0 rounded-full bg-muted-foreground/30" style={{ width: `${before}%` }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-primary transition-all duration-700" style={{ width: `${after}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ---- Processing Animation ----
function ProcessingAnimation() {
  const [currentStep, setCurrentStep] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep(prev => (prev + 1) % PROCESSING_LABELS.length)
    }, 2400)
    return () => clearInterval(interval)
  }, [])

  const progress = ((currentStep + 1) / PROCESSING_LABELS.length) * 100

  return (
    <div className="flex flex-col items-center justify-center py-16 space-y-6">
      <div className="relative">
        <div className="h-16 w-16 rounded-full border-4 border-primary/20 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-accent animate-ping" />
      </div>
      <div className="text-center space-y-2">
        <p className="text-sm font-medium text-foreground tracking-wide">{PROCESSING_LABELS[currentStep]}</p>
        <p className="text-xs text-muted-foreground">Multi-agent optimization in progress</p>
      </div>
      <div className="w-64">
        <Progress value={progress} className="h-1.5" />
      </div>
      <div className="flex gap-2">
        {PROCESSING_LABELS.map((_, i) => (
          <div key={i} className={cn('h-1.5 w-1.5 rounded-full transition-all duration-300', i <= currentStep ? 'bg-primary scale-125' : 'bg-muted-foreground/30')} />
        ))}
      </div>
    </div>
  )
}

// ---- Dimension Tab Content ----
function DimensionTabContent({
  title,
  icon,
  improvements,
  scoreBefore,
  scoreAfter,
  metrics,
}: {
  title: string
  icon: React.ReactNode
  improvements?: string
  scoreBefore?: number
  scoreAfter?: number
  metrics: { label: string; value: string | number }[]
}) {
  return (
    <div className="space-y-4 p-1">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h4 className="font-serif font-semibold tracking-wide">{title}</h4>
      </div>
      <div className="flex flex-wrap gap-3 mb-4">
        {metrics.map((m, i) => (
          <div key={i} className="bg-secondary/60 rounded-lg px-3 py-2 text-center min-w-[80px]">
            <div className="text-lg font-bold text-primary">{m.value}</div>
            <div className="text-xs text-muted-foreground">{m.label}</div>
          </div>
        ))}
      </div>
      {(scoreBefore != null && scoreAfter != null) && (
        <ScoreBar label={title} before={scoreBefore} after={scoreAfter} />
      )}
      {improvements && (
        <div className="mt-4">
          <h5 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Improvements Applied</h5>
          <div className="bg-background rounded-lg p-3 border border-border/50">
            {renderMarkdown(improvements)}
          </div>
        </div>
      )}
    </div>
  )
}

// ---- Prompt Library Card ----
function PromptCard({
  prompt,
  onLoad,
  onDelete,
}: {
  prompt: SavedPrompt
  onLoad: () => void
  onDelete: () => void
}) {
  return (
    <Card className="shadow-md hover:shadow-lg transition-all duration-300 group">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm font-serif font-semibold truncate">{prompt.title}</CardTitle>
            <CardDescription className="mt-1 flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">{prompt.useCase}</Badge>
              <span className="text-xs text-muted-foreground">{formatDate(prompt.savedAt)}</span>
            </CardDescription>
          </div>
          <div className="flex items-center gap-1 ml-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">{prompt.overallScore}</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        <p className="text-xs text-muted-foreground font-mono line-clamp-2">{prompt.optimizedPrompt}</p>
      </CardContent>
      <CardFooter className="pt-2 flex gap-2">
        <Button size="sm" variant="default" className="flex-1 text-xs" onClick={onLoad}>
          <ArrowRight className="h-3 w-3 mr-1" /> Load to Editor
        </Button>
        <Button size="sm" variant="destructive" className="text-xs px-2" onClick={onDelete}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </CardFooter>
    </Card>
  )
}

// ---- Main Page ----
export default function Page() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<'optimizer' | 'library'>('optimizer')

  // Sample data toggle
  const [showSampleData, setShowSampleData] = useState(false)

  // Input state
  const [draftPrompt, setDraftPrompt] = useState('')
  const [useCase, setUseCase] = useState<string>('Chatbot')
  const [contextNotes, setContextNotes] = useState('')
  const [contextOpen, setContextOpen] = useState(false)

  // Processing state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)

  // Response state
  const [optimizationResult, setOptimizationResult] = useState<PromptOptimizationResponse | null>(null)
  const [originalPrompt, setOriginalPrompt] = useState<string>('')
  const [sessionId, setSessionId] = useState<string | null>(null)

  // Output UI state
  const [compareMode, setCompareMode] = useState(false)
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Library state
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterUseCase, setFilterUseCase] = useState<string>('All')

  // Agent activity monitoring
  const agentActivity = useLyzrAgentEvents(sessionId)
  const [showAgentActivity, setShowAgentActivity] = useState(false)

  // Load saved prompts from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('prompt-library')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setSavedPrompts(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Save to localStorage when savedPrompts changes
  useEffect(() => {
    try {
      localStorage.setItem('prompt-library', JSON.stringify(savedPrompts))
    } catch {
      // ignore storage errors
    }
  }, [savedPrompts])

  // Apply sample data
  useEffect(() => {
    if (showSampleData) {
      setDraftPrompt(SAMPLE_DRAFT_PROMPT)
      setUseCase('Chatbot')
      setOptimizationResult(SAMPLE_RESPONSE)
      setOriginalPrompt(SAMPLE_DRAFT_PROMPT)
      setSavedPrompts(prev => {
        const existing = prev.filter(p => !p.id.startsWith('sample-'))
        return [...SAMPLE_SAVED_PROMPTS, ...existing]
      })
    } else {
      setDraftPrompt('')
      setOptimizationResult(null)
      setOriginalPrompt('')
      setSavedPrompts(prev => prev.filter(p => !p.id.startsWith('sample-')))
    }
  }, [showSampleData])

  // Handle optimize
  const handleOptimize = useCallback(async () => {
    if (!draftPrompt.trim()) {
      setValidationError('Please enter a prompt to optimize')
      return
    }
    setValidationError(null)
    setError(null)
    setLoading(true)
    setOptimizationResult(null)
    setOriginalPrompt(draftPrompt)
    setActiveAgentId(MANAGER_AGENT_ID)
    setSaved(false)

    const newSessionId = generateId()
    setSessionId(newSessionId)

    const message = `Target Use Case: ${useCase}\n\nDraft Prompt:\n${draftPrompt}${contextNotes.trim() ? `\n\nAdditional Context:\n${contextNotes}` : ''}`

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID, { session_id: newSessionId })

      if (result.success && result?.response?.status === 'success') {
        const data = result.response.result as PromptOptimizationResponse
        setOptimizationResult(data)
      } else {
        const fallbackMessage = result?.response?.message ?? result?.error ?? 'Optimization failed. Please try again.'
        setError(fallbackMessage)
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [draftPrompt, useCase, contextNotes])

  // Handle copy
  const handleCopy = useCallback(async (text: string) => {
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [])

  // Handle download
  const handleDownload = useCallback((text: string) => {
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'optimized-prompt.txt'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [])

  // Handle save to library
  const handleSaveToLibrary = useCallback(() => {
    if (!optimizationResult?.final_optimized_prompt) return
    const newPrompt: SavedPrompt = {
      id: generateId(),
      title: (originalPrompt?.slice(0, 50) ?? 'Untitled') + (originalPrompt && originalPrompt.length > 50 ? '...' : ''),
      originalPrompt: originalPrompt,
      optimizedPrompt: optimizationResult.final_optimized_prompt,
      useCase: useCase,
      savedAt: new Date().toISOString(),
      optimizationSummary: optimizationResult?.optimization_summary ?? '',
      overallScore: optimizationResult?.overall_improvement_score ?? 0,
    }
    setSavedPrompts(prev => [newPrompt, ...prev])
    setSaved(true)
  }, [optimizationResult, originalPrompt, useCase])

  // Handle load from library
  const handleLoadFromLibrary = useCallback((prompt: SavedPrompt) => {
    setDraftPrompt(prompt.originalPrompt)
    setUseCase(prompt.useCase)
    setActiveScreen('optimizer')
  }, [])

  // Handle delete from library
  const handleDeleteFromLibrary = useCallback((id: string) => {
    setSavedPrompts(prev => prev.filter(p => p.id !== id))
  }, [])

  // Filter library
  const filteredPrompts = savedPrompts.filter(p => {
    const matchesSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.originalPrompt.toLowerCase().includes(searchQuery.toLowerCase()) || p.optimizedPrompt.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = filterUseCase === 'All' || p.useCase === filterUseCase
    return matchesSearch && matchesFilter
  })

  const currentResult = optimizationResult
  const optimizedText = currentResult?.final_optimized_prompt ?? ''
  const overallScore = currentResult?.overall_improvement_score ?? 0

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <aside className="w-[220px] min-h-screen bg-card border-r border-border/50 flex flex-col">
        <div className="p-5">
          <div className="flex items-center gap-2 mb-1">
            <Wand2 className="h-5 w-5 text-primary" />
            <h1 className="font-serif text-lg font-bold tracking-wide text-foreground">Prompt Optimizer</h1>
          </div>
          <div className="h-0.5 w-12 bg-accent rounded-full mt-1" />
        </div>

        <nav className="flex-1 px-3 space-y-1">
          <button
            onClick={() => setActiveScreen('optimizer')}
            className={cn('w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200', activeScreen === 'optimizer' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}
          >
            <Sparkles className="h-4 w-4" />
            Optimizer
          </button>
          <button
            onClick={() => setActiveScreen('library')}
            className={cn('w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200', activeScreen === 'library' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}
          >
            <BookOpen className="h-4 w-4" />
            Prompt Library
            {savedPrompts.length > 0 && (
              <Badge variant="secondary" className="ml-auto text-xs h-5 min-w-[20px] flex items-center justify-center">{savedPrompts.length}</Badge>
            )}
          </button>
        </nav>

        {/* Agent Activity Toggle */}
        <div className="px-3 pb-2">
          <button
            onClick={() => setShowAgentActivity(!showAgentActivity)}
            className={cn('w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200', showAgentActivity ? 'bg-accent text-accent-foreground shadow-sm' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}
          >
            <Activity className="h-4 w-4" />
            Agent Activity
          </button>
        </div>

        {/* Agent Info */}
        <div className="px-3 pb-4">
          <Separator className="mb-3" />
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 px-1">Agents</h3>
          <div className="space-y-1.5">
            {AGENTS_INFO.map(agent => (
              <div key={agent.id} className="flex items-center gap-2 px-1">
                <div className={cn('h-1.5 w-1.5 rounded-full', activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : (loading && agent.role === 'Manager' ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40'))} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
                  <p className="text-[10px] text-muted-foreground">{agent.model}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen overflow-hidden flex flex-col">
        {/* Top Bar */}
        <header className="px-6 py-3 border-b border-border/50 flex items-center justify-between bg-card/50">
          <div>
            <h2 className="font-serif text-base font-semibold tracking-wide">
              {activeScreen === 'optimizer' ? 'Prompt Workspace' : 'Prompt Library'}
            </h2>
            <p className="text-xs text-muted-foreground">
              {activeScreen === 'optimizer' ? 'Multi-agent prompt optimization pipeline' : 'Your saved optimized prompts'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
            <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
          </div>
        </header>

        {/* Agent Activity Panel */}
        {showAgentActivity && (
          <div className="border-b border-border/50">
            <AgentActivityPanel {...agentActivity} className="rounded-none border-0" />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeScreen === 'optimizer' ? (
            <OptimizerScreen
              draftPrompt={draftPrompt}
              setDraftPrompt={setDraftPrompt}
              useCase={useCase}
              setUseCase={setUseCase}
              contextNotes={contextNotes}
              setContextNotes={setContextNotes}
              contextOpen={contextOpen}
              setContextOpen={setContextOpen}
              loading={loading}
              error={error}
              validationError={validationError}
              optimizationResult={currentResult}
              originalPrompt={originalPrompt}
              optimizedText={optimizedText}
              overallScore={overallScore}
              compareMode={compareMode}
              setCompareMode={setCompareMode}
              copied={copied}
              saved={saved}
              handleOptimize={handleOptimize}
              handleCopy={handleCopy}
              handleDownload={handleDownload}
              handleSaveToLibrary={handleSaveToLibrary}
            />
          ) : (
            <LibraryScreen
              prompts={filteredPrompts}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              filterUseCase={filterUseCase}
              setFilterUseCase={setFilterUseCase}
              onLoad={handleLoadFromLibrary}
              onDelete={handleDeleteFromLibrary}
              onGoToOptimizer={() => setActiveScreen('optimizer')}
            />
          )}
        </div>
      </main>
    </div>
  )
}

// ---- Optimizer Screen ----
function OptimizerScreen({
  draftPrompt,
  setDraftPrompt,
  useCase,
  setUseCase,
  contextNotes,
  setContextNotes,
  contextOpen,
  setContextOpen,
  loading,
  error,
  validationError,
  optimizationResult,
  originalPrompt,
  optimizedText,
  overallScore,
  compareMode,
  setCompareMode,
  copied,
  saved,
  handleOptimize,
  handleCopy,
  handleDownload,
  handleSaveToLibrary,
}: {
  draftPrompt: string
  setDraftPrompt: (v: string) => void
  useCase: string
  setUseCase: (v: string) => void
  contextNotes: string
  setContextNotes: (v: string) => void
  contextOpen: boolean
  setContextOpen: (v: boolean) => void
  loading: boolean
  error: string | null
  validationError: string | null
  optimizationResult: PromptOptimizationResponse | null
  originalPrompt: string
  optimizedText: string
  overallScore: number
  compareMode: boolean
  setCompareMode: (v: boolean) => void
  copied: boolean
  saved: boolean
  handleOptimize: () => void
  handleCopy: (text: string) => void
  handleDownload: (text: string) => void
  handleSaveToLibrary: () => void
}) {
  return (
    <div className="p-6 grid grid-cols-1 lg:grid-cols-[45%_55%] gap-6 max-w-[1400px] mx-auto">
      {/* Left Column - Input */}
      <div className="space-y-4">
        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base tracking-wide flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Draft Prompt
            </CardTitle>
            <CardDescription className="text-xs">Paste your draft prompt below for multi-agent optimization</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Textarea
                placeholder="Paste your draft prompt here..."
                value={draftPrompt}
                onChange={(e) => {
                  setDraftPrompt(e.target.value)
                  if (validationError) {
                    // clear validation on type
                  }
                }}
                className="min-h-[200px] font-mono text-sm resize-y bg-background border-border/50"
                rows={10}
              />
              <div className="absolute bottom-2 right-2 flex gap-2">
                <Badge variant="secondary" className="text-[10px]">{draftPrompt.length} chars</Badge>
                <Badge variant="secondary" className="text-[10px]">~{estimateTokens(draftPrompt)} tokens</Badge>
              </div>
            </div>
            {validationError && (
              <div className="flex items-center gap-2 text-destructive text-xs">
                <AlertCircle className="h-3.5 w-3.5" />
                {validationError}
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Use Case</Label>
              <Select value={useCase} onValueChange={setUseCase}>
                <SelectTrigger className="bg-background border-border/50">
                  <SelectValue placeholder="Select use case" />
                </SelectTrigger>
                <SelectContent>
                  {USE_CASES.map(uc => (
                    <SelectItem key={uc} value={uc}>{uc}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Collapsible open={contextOpen} onOpenChange={setContextOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-between text-xs text-muted-foreground hover:text-foreground px-1">
                  <span>Additional Context (Optional)</span>
                  {contextOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <Textarea
                  placeholder="Add any context notes, target audience info, or specific requirements..."
                  value={contextNotes}
                  onChange={(e) => setContextNotes(e.target.value)}
                  className="mt-2 min-h-[80px] text-sm bg-background border-border/50"
                  rows={3}
                />
              </CollapsibleContent>
            </Collapsible>

            <Button
              onClick={handleOptimize}
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-sm"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Optimizing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Optimize Prompt
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Optimization Summary Card */}
        {optimizationResult && (
          <Card className="shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="font-serif text-base tracking-wide flex items-center gap-2">
                <Zap className="h-4 w-4 text-accent" />
                Optimization Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-4">
                <div className="h-16 w-16 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">
                  <span className="text-xl font-bold text-primary">{overallScore}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Overall Score</p>
                  <p className="text-xs text-muted-foreground">Combined improvement across all dimensions</p>
                </div>
              </div>
              {optimizationResult?.optimization_summary && (
                <div className="bg-background rounded-lg p-3 border border-border/50">
                  {renderMarkdown(optimizationResult.optimization_summary)}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right Column - Output */}
      <div className="space-y-4">
        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="font-serif text-base tracking-wide flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-accent" />
                  Optimized Result
                </CardTitle>
                <CardDescription className="text-xs mt-1">Production-ready optimized prompt</CardDescription>
              </div>
              {optimizedText && (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => handleCopy(optimizedText)}
                    title="Copy to clipboard"
                  >
                    {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4 text-muted-foreground" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => handleDownload(optimizedText)}
                    title="Download as file"
                  >
                    <Download className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              )}
            </div>
            {optimizedText && (
              <div className="flex items-center gap-2 mt-2">
                <Label htmlFor="compare-toggle" className="text-xs text-muted-foreground cursor-pointer">Optimized Only</Label>
                <Switch id="compare-toggle" checked={compareMode} onCheckedChange={setCompareMode} />
                <Label htmlFor="compare-toggle" className="text-xs text-muted-foreground cursor-pointer">Compare</Label>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {loading ? (
              <ProcessingAnimation />
            ) : error ? (
              <div className="py-12 text-center space-y-3">
                <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
                <p className="text-sm text-destructive font-medium">Optimization Failed</p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">{error}</p>
                <Button variant="outline" size="sm" onClick={handleOptimize} className="mt-2">
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Retry
                </Button>
              </div>
            ) : optimizedText ? (
              <div>
                {compareMode ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <h5 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Original</h5>
                      <ScrollArea className="h-[280px]">
                        <div className="bg-destructive/5 rounded-lg p-3 border border-destructive/20">
                          <pre className="text-xs font-mono whitespace-pre-wrap text-foreground/80">{originalPrompt}</pre>
                        </div>
                      </ScrollArea>
                    </div>
                    <div>
                      <h5 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Optimized</h5>
                      <ScrollArea className="h-[280px]">
                        <div className="bg-green-500/5 rounded-lg p-3 border border-green-500/20">
                          <pre className="text-xs font-mono whitespace-pre-wrap text-foreground">{optimizedText}</pre>
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                ) : (
                  <ScrollArea className="h-[300px]">
                    <div className="bg-background rounded-lg p-4 border border-border/50">
                      <pre className="text-sm font-mono whitespace-pre-wrap text-foreground leading-relaxed">{optimizedText}</pre>
                    </div>
                  </ScrollArea>
                )}
              </div>
            ) : (
              <div className="py-16 text-center space-y-3">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto">
                  <Wand2 className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground font-medium">No optimized prompt yet</p>
                <p className="text-xs text-muted-foreground">Paste your draft prompt and click "Optimize Prompt" to begin</p>
              </div>
            )}
          </CardContent>
          {optimizedText && (
            <CardFooter className="pt-0">
              <Button
                variant="secondary"
                size="sm"
                className="w-full text-xs"
                onClick={handleSaveToLibrary}
                disabled={saved}
              >
                {saved ? (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1.5 text-green-600" />
                    Saved to Library
                  </>
                ) : (
                  <>
                    <BookOpen className="h-3.5 w-3.5 mr-1.5" />
                    Save to Library
                  </>
                )}
              </Button>
            </CardFooter>
          )}
        </Card>

        {/* Dimension Tabs */}
        {optimizationResult && (
          <Card className="shadow-md">
            <CardContent className="pt-5">
              <Tabs defaultValue="clarity">
                <TabsList className="grid w-full grid-cols-4 h-9">
                  <TabsTrigger value="clarity" className="text-xs px-1">
                    <Eye className="h-3 w-3 mr-1 hidden sm:inline-block" /> Clarity
                  </TabsTrigger>
                  <TabsTrigger value="structure" className="text-xs px-1">
                    <FileText className="h-3 w-3 mr-1 hidden sm:inline-block" /> Structure
                  </TabsTrigger>
                  <TabsTrigger value="context" className="text-xs px-1">
                    <Shield className="h-3 w-3 mr-1 hidden sm:inline-block" /> Context
                  </TabsTrigger>
                  <TabsTrigger value="edge" className="text-xs px-1">
                    <AlertTriangle className="h-3 w-3 mr-1 hidden sm:inline-block" /> Edge Cases
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="clarity" className="mt-4">
                  <DimensionTabContent
                    title="Clarity Analysis"
                    icon={<Eye className="h-4 w-4 text-primary" />}
                    improvements={optimizationResult?.clarity_analysis?.improvements}
                    scoreBefore={optimizationResult?.clarity_analysis?.score_before}
                    scoreAfter={optimizationResult?.clarity_analysis?.score_after}
                    metrics={[
                      { label: 'Issues Found', value: optimizationResult?.clarity_analysis?.issues_found ?? 0 },
                      { label: 'Score Before', value: optimizationResult?.clarity_analysis?.score_before ?? 0 },
                      { label: 'Score After', value: optimizationResult?.clarity_analysis?.score_after ?? 0 },
                    ]}
                  />
                </TabsContent>

                <TabsContent value="structure" className="mt-4">
                  <DimensionTabContent
                    title="Structure Analysis"
                    icon={<FileText className="h-4 w-4 text-primary" />}
                    improvements={optimizationResult?.structure_analysis?.improvements}
                    scoreBefore={optimizationResult?.structure_analysis?.score_before}
                    scoreAfter={optimizationResult?.structure_analysis?.score_after}
                    metrics={[
                      { label: 'Issues Found', value: optimizationResult?.structure_analysis?.issues_found ?? 0 },
                      { label: 'Tokens Saved', value: optimizationResult?.structure_analysis?.tokens_saved ?? 0 },
                      { label: 'Score After', value: optimizationResult?.structure_analysis?.score_after ?? 0 },
                    ]}
                  />
                </TabsContent>

                <TabsContent value="context" className="mt-4">
                  <DimensionTabContent
                    title="Context & Guardrails"
                    icon={<Shield className="h-4 w-4 text-primary" />}
                    improvements={optimizationResult?.context_guardrails_analysis?.improvements}
                    scoreBefore={optimizationResult?.context_guardrails_analysis?.score_before}
                    scoreAfter={optimizationResult?.context_guardrails_analysis?.score_after}
                    metrics={[
                      { label: 'Context Added', value: optimizationResult?.context_guardrails_analysis?.context_additions ?? 0 },
                      { label: 'Guardrails', value: optimizationResult?.context_guardrails_analysis?.guardrails_added ?? 0 },
                      { label: 'Score After', value: optimizationResult?.context_guardrails_analysis?.score_after ?? 0 },
                    ]}
                  />
                </TabsContent>

                <TabsContent value="edge" className="mt-4">
                  <DimensionTabContent
                    title="Edge Case Analysis"
                    icon={<AlertTriangle className="h-4 w-4 text-primary" />}
                    improvements={optimizationResult?.edge_case_analysis?.improvements}
                    scoreBefore={optimizationResult?.edge_case_analysis?.score_before}
                    scoreAfter={optimizationResult?.edge_case_analysis?.score_after}
                    metrics={[
                      { label: 'Edge Cases', value: optimizationResult?.edge_case_analysis?.edge_cases_found ?? 0 },
                      { label: 'Fallbacks', value: optimizationResult?.edge_case_analysis?.fallbacks_added ?? 0 },
                      { label: 'Score After', value: optimizationResult?.edge_case_analysis?.score_after ?? 0 },
                    ]}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

// ---- Library Screen ----
function LibraryScreen({
  prompts,
  searchQuery,
  setSearchQuery,
  filterUseCase,
  setFilterUseCase,
  onLoad,
  onDelete,
  onGoToOptimizer,
}: {
  prompts: SavedPrompt[]
  searchQuery: string
  setSearchQuery: (v: string) => void
  filterUseCase: string
  setFilterUseCase: (v: string) => void
  onLoad: (prompt: SavedPrompt) => void
  onDelete: (id: string) => void
  onGoToOptimizer: () => void
}) {
  const allCategories = ['All', ...USE_CASES]

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-5">
      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search saved prompts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-card border-border/50"
          />
        </div>
        <ScrollArea className="w-full">
          <div className="flex gap-2 pb-1">
            {allCategories.map(cat => (
              <Badge
                key={cat}
                variant={filterUseCase === cat ? 'default' : 'secondary'}
                className={cn('cursor-pointer whitespace-nowrap text-xs transition-all', filterUseCase === cat ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary/80')}
                onClick={() => setFilterUseCase(cat)}
              >
                {cat}
              </Badge>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Prompt Grid */}
      {prompts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {prompts.map(prompt => (
            <PromptCard
              key={prompt.id}
              prompt={prompt}
              onLoad={() => onLoad(prompt)}
              onDelete={() => onDelete(prompt.id)}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center space-y-4">
          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">No saved prompts yet</p>
            <p className="text-xs text-muted-foreground mt-1">Optimize your first prompt to get started</p>
          </div>
          <Button variant="default" size="sm" onClick={onGoToOptimizer}>
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            Go to Optimizer
          </Button>
        </div>
      )}
    </div>
  )
}
