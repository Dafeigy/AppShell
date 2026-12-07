import { useEffect, useId, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowUpRight, AudioLines, Code2, Lightbulb, RotateCcw, Sparkles, WandSparkles } from "lucide-react"
import { AiStatus } from "@/components/ui/ai-status"
import { ModelPicker, type PickerModel } from "@/components/ui/model-picker"
import { PromptBox, type PromptEffort } from "@/components/ui/prompt-box"
import { StreamingResponse, type StreamingResponseStatus } from "@/components/ui/streaming-response"
import { mockReplyFor, type ReplyMode } from "@/lib/aikit-mock"

const models: PickerModel[] = [
  { id: "gpt-4.1", name: "GPT-4.1", provider: "OpenAI", description: "擅长复杂任务", speed: 4, intelligence: 5, icon: <span className="ai-model-glyph ai-model-openai">✳</span> },
  { id: "claude-sonnet", name: "Claude 3.7 Sonnet", provider: "Anthropic", description: "写作与推理", speed: 4, intelligence: 5, icon: <span className="ai-model-glyph ai-model-claude">A</span> },
  { id: "gemini-flash", name: "Gemini 2.5 Flash", provider: "Google", description: "快速响应", speed: 5, intelligence: 4, icon: <span className="ai-model-glyph ai-model-gemini">✦</span> },
]

const suggestions = [
  { icon: Lightbulb, label: "帮我梳理一个新想法", prompt: "我有一个新想法，帮我把它梳理成清晰的计划。" },
  { icon: Code2, label: "解释一段代码", prompt: "用简单易懂的方式解释一下 React 中的 useEffect。" },
  { icon: WandSparkles, label: "润色这段文字", prompt: "帮我写一段简洁、自然的产品发布介绍。" },
]

const replyModes = [
  { id: "auto", label: "自动" },
  { id: "thinking", label: "思考", color: "#C45D31" },
  { id: "writing", label: "写作" },
] as const satisfies readonly (PromptEffort & { id: ReplyMode })[]

const promptEfforts: Record<ReplyMode, PromptEffort[]> = {
  auto: [replyModes[0], replyModes[1]],
  thinking: [replyModes[1]],
  writing: [replyModes[2]],
}

type Preparation = "thinking" | "analyzing" | "writing"
type Phase = Preparation | StreamingResponseStatus
type Turn = { id: number; prompt: string; reply: string; model: string; mode: Exclude<ReplyMode, "auto">; phase: Phase }

const preparation: Record<Preparation, { label: string; detail: string; next: Phase; duration: number }> = {
  thinking: { label: "思考中", detail: "梳理问题", next: "analyzing", duration: 850 },
  analyzing: { label: "分析中", detail: "整理要点和示例", next: "writing", duration: 750 },
  writing: { label: "写作中", detail: "组织回复", next: "streaming", duration: 850 },
}

const isPreparing = (phase: Phase | undefined): phase is Preparation =>
  phase === "thinking" || phase === "analyzing" || phase === "writing"

const isGenerating = (phase: Phase | undefined) => isPreparing(phase) || phase === "streaming"

export function AIkit() {
  const [draft, setDraft] = useState("")
  const [turns, setTurns] = useState<Turn[]>([])
  const [model, setModel] = useState("gpt-4.1")
  const [mode, setMode] = useState<ReplyMode>("auto")
  const modeGroup = useId()
  const nextId = useRef(0)
  const conversationRef = useRef<HTMLDivElement>(null)
  const conversationContentRef = useRef<HTMLDivElement>(null)
  const followLatest = useRef(true)
  const activeTurn = turns[turns.length - 1]
  const activeId = activeTurn?.id
  const activePhase = activeTurn?.phase
  const generating = isGenerating(activePhase)

  useEffect(() => {
    const viewport = conversationRef.current
    const content = conversationContentRef.current
    if (!viewport || !content) return

    let lastScrollTop = viewport.scrollTop
    const updateFollow = () => {
      const scrollTop = viewport.scrollTop
      if (scrollTop === lastScrollTop) return
      lastScrollTop = scrollTop
      // Resume following when the reader scrolls back near the latest message.
      followLatest.current = viewport.scrollHeight - viewport.clientHeight - scrollTop <= 24
    }

    const observer = new ResizeObserver(() => {
      updateFollow()
      if (!followLatest.current) return
      viewport.scrollTop = viewport.scrollHeight
      // Ignore the scroll event queued by this automatic adjustment.
      lastScrollTop = viewport.scrollTop
    })

    viewport.addEventListener("scroll", updateFollow, { passive: true })
    observer.observe(viewport)
    observer.observe(content)
    return () => {
      viewport.removeEventListener("scroll", updateFollow)
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!isPreparing(activePhase)) return
    const { next, duration } = preparation[activePhase]
    const timer = window.setTimeout(() => {
      setTurns((current) => current.map((turn) =>
        turn.id === activeId && turn.phase === activePhase ? { ...turn, phase: next } : turn,
      ))
    }, duration)
    return () => window.clearTimeout(timer)
  }, [activeId, activePhase])

  const submit = (value: string, selectedMode = mode) => {
    const prompt = value.trim()
    if (!prompt || generating) return
    const mock = mockReplyFor(prompt, selectedMode)
    const turn: Turn = { id: ++nextId.current, prompt, model, ...mock, phase: mock.mode }

    followLatest.current = true
    setTurns((current) => isGenerating(current[current.length - 1]?.phase) ? current : [...current, turn])
  }

  const finish = (id: number) => {
    setTurns((current) => current.map((turn) =>
      turn.id === id && turn.phase === "streaming" ? { ...turn, phase: "done" } : turn,
    ))
  }

  const stop = () => {
    setTurns((current) => current.map((turn) => {
      if (turn.id !== activeId || !isGenerating(turn.phase)) return turn
      return { ...turn, phase: "stopped", reply: isPreparing(turn.phase) ? "" : turn.reply }
    }))
  }

  const reset = () => {
    followLatest.current = true
    setDraft("")
    setTurns([])
    setModel(models[0].id)
    setMode("auto")
  }

  return (
    <div className="aikit-page">
      <section className="aikit-card" aria-label="AI 助手">
        <header className="aikit-card-header">
          <div className="aikit-title-icon"><Sparkles size={18} strokeWidth={1.8} /></div>
          <div className="aikit-title-copy">
            <div className="aikit-title-line"><h1>AI 助手</h1></div>
            <p>从灵感到行动，和 AI 一起探索。</p>
          </div>
          <button className="aikit-reset" type="button" onClick={reset} aria-label="重置交互状态" title="重置">
            <RotateCcw size={14} />重置
          </button>
        </header>

        <div ref={conversationRef} className="aikit-conversation">
          <div ref={conversationContentRef} className="aikit-conversation-content">
            <AnimatePresence mode="wait">
              {turns.length === 0 ? (
                <motion.div key="welcome" className="aikit-welcome" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
                  <div className="aikit-orb"><AudioLines size={24} strokeWidth={1.5} /></div>
                  <h2>今天想一起做点什么？</h2>
                  <p>试试这些问题，或直接输入你的想法。</p>
                  <div className="aikit-suggestions" aria-label="推荐问题">
                    {suggestions.map(({ icon: Icon, label, prompt: suggestion }) => (
                      <button key={label} type="button" className="aikit-suggestion" onClick={() => submit(suggestion)}>
                        <Icon size={15} strokeWidth={1.8} /><span>{label}</span><ArrowUpRight size={13} className="aikit-suggestion-arrow" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div key="conversation" className="aikit-turn-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                  {turns.map((turn) => {
                    const { phase } = turn
                    const retry = () => submit(turn.prompt, turn.mode)
                    const modelName = models.find((item) => item.id === turn.model)?.name
                    return (
                      <motion.div key={turn.id} className="aikit-turn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                        <div className="aikit-user-message"><span>{turn.prompt}</span></div>
                        <div className="aikit-assistant-row"><div className="aikit-assistant-avatar" aria-hidden="true" />
                          <div className="aikit-assistant-content">
                            <div className="aikit-assistant-meta">
                              <strong>AI 助手</strong>
                              <span aria-hidden="true">·</span>
                              <span>{modelName}</span>
                              {phase === "streaming" && <span role="status">正在输出</span>}
                              {phase === "stopped" && <span role="status">已停止</span>}
                            </div>
                            {isPreparing(phase) ? (
                              <div className="aikit-status">
                                <AiStatus state={phase} label={preparation[phase].label} detail={preparation[phase].detail} />
                              </div>
                            ) : turn.reply ? (
                              <div className="aikit-answer">
                                <StreamingResponse
                                  text={turn.reply}
                                  status={phase}
                                  speed={16}
                                  onComplete={() => finish(turn.id)}
                                  onRetry={retry}
                                />
                              </div>
                            ) : (
                              <button className="aikit-retry" type="button" onClick={retry} disabled={generating}>
                                <RotateCcw size={14} aria-hidden="true" /> 重试
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <footer className="aikit-compose">
          <div className="aikit-compose-tools">
            <span className="aikit-compose-label">模型</span>
            <ModelPicker className="aikit-model-picker" models={models} value={model} onChange={setModel} />
            <fieldset className="aikit-reply-modes">
              <legend className="sr-only">回复方式</legend>
              {replyModes.map(({ id, label }) => (
                <label key={id}>
                  <input className="sr-only" type="radio" name={modeGroup} value={id} checked={mode === id} onChange={() => setMode(id)} />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <PromptBox
            value={draft}
            onValueChange={setDraft}
            onSubmit={(value, effort) => submit(value, effort.id === "thinking" ? "thinking" : mode)}
            onStop={stop}
            status={generating ? "streaming" : "idle"}
            efforts={promptEfforts[mode]}
            placeholder="问点什么，或描述你正在思考的事…"
            hint={<span>{mode === "auto" ? "长按发送可先思考" : "AI 生成内容仅供参考"}</span>}
            inputProps={{ "aria-label": "输入你的问题" }}
            actions={<span className="aikit-shortcut">按 <kbd>Enter</kbd> 发送</span>}
          />
        </footer>
      </section>
    </div>
  )
}
