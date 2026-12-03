import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowUpRight, AudioLines, Bot, Code2, Lightbulb, RotateCcw, Sparkles, WandSparkles } from "lucide-react"
import { AiStatus } from "@/components/ui/ai-status"
import { ModelPicker, type PickerModel } from "@/components/ui/model-picker"
import { PromptBox } from "@/components/ui/prompt-box"
import { StreamingResponse } from "@/components/ui/streaming-response"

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

const responseFor = (question: string) => {
  if (question.includes("useEffect") || question.includes("代码")) return `可以把 **useEffect** 理解成 React 组件和外部系统之间的同步工具。组件渲染后，React 会运行 effect；依赖项变化时先清理旧 effect，再运行新的。\n\n### 常见用法\n\n- 依赖数组为空：组件挂载后运行一次。\n- 依赖数组有值：这些值变化后重新运行。\n- 返回清理函数：取消订阅、计时器或旧请求。\n\n如果逻辑只是在计算新状态，通常直接在渲染中计算即可，不需要额外的 effect。`
  if (question.includes("润色") || question.includes("发布")) return `为每个好想法，找到更简单的实现方式。\n\n我们很高兴推出全新的体验：从灵感整理到行动计划，让每一步都更清晰、更容易开始。现在就试试看，把你的下一个想法变成真实进展。\n\n这版文字保持了轻快、明确的语气；如果你告诉我产品受众或品牌风格，我还能继续调整。`
  return `当然可以。把一个新想法变成可执行计划，可以先从「目标、用户、验证」三个方向逐步收敛。\n\n### 一个轻量的梳理框架\n\n1. **描述目标**：用一句话说明你想解决什么问题，以及希望带来什么改变。\n2. **明确用户**：列出最需要这个方案的人群，补充他们目前是怎么应对的。\n3. **提出假设**：写下你认为成立、但还需要验证的关键判断。\n4. **设计最小验证**：选择一件一周内能完成的小实验，收集真实反馈。\n\n你可以先告诉我这个想法是什么，我会和你一起把它拆成下一步行动。`
}

type Phase = "idle" | "researching" | "writing" | "responding" | "done"
type Turn = { id: number; prompt: string; reply: string; model: string }

export function AIkit() {
  const [draft, setDraft] = useState("")
  const [turns, setTurns] = useState<Turn[]>([])
  const [model, setModel] = useState("gpt-4.1")
  const [phase, setPhase] = useState<Phase>("idle")
  const [request, setRequest] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (phase !== "researching" && phase !== "writing" && phase !== "responding") return
    const next: Phase = phase === "researching" ? "writing" : phase === "writing" ? "responding" : "done"
    const timer = window.setTimeout(() => setPhase(next), phase === "responding" ? 3200 : 750)
    return () => window.clearTimeout(timer)
  }, [phase, request])

  useEffect(() => {
    if (phase !== "researching" && phase !== "writing" && phase !== "responding") return
    const interval = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 250)
    return () => window.clearInterval(interval)
  }, [phase, startedAt])

  const submit = (value: string) => {
    if (!value.trim() || phase === "researching" || phase === "writing" || phase === "responding") return
    const nextRequest = request + 1
    setTurns((current) => [...current, { id: nextRequest, prompt: value.trim(), reply: responseFor(value), model }])
    setStartedAt(Date.now())
    setElapsed(0)
    setRequest(nextRequest)
    setPhase("researching")
  }

  const stop = () => setPhase("done")

  const reset = () => {
    setDraft("")
    setTurns([])
    setModel(models[0].id)
    setPhase("idle")
    setRequest(0)
    setStartedAt(0)
    setElapsed(0)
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

        <div className="aikit-conversation">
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
                {turns.map((turn, index) => {
                  const isLatest = index === turns.length - 1
                  const turnPhase = isLatest ? phase : "done"
                  return (
                    <motion.div key={turn.id} className="aikit-turn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                      <div className="aikit-user-message"><span>{turn.prompt}</span></div>
                      <div className="aikit-assistant-row"><div className="aikit-assistant-avatar"><Bot size={16} /></div>
                        <div className="aikit-assistant-content">
                          <div className="aikit-assistant-meta"><strong>AI 助手</strong><span>·</span><span>{turnPhase === "done" ? models.find((item) => item.id === turn.model)?.name : "正在生成"}</span></div>
                          {turnPhase === "researching" ? <div className="aikit-status"><AiStatus state="researching" detail="正在整理问题" elapsed={elapsed} /></div>
                            : turnPhase === "writing" ? <div className="aikit-status"><AiStatus state="writing" detail="组织回答" elapsed={elapsed} /></div>
                              : <div className="aikit-answer"><StreamingResponse key={turn.id} text={turn.reply} status={turnPhase === "done" ? "done" : "streaming"} actions onRetry={() => submit(turn.prompt)} /></div>}
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="aikit-compose">
          <div className="aikit-compose-tools"><span className="aikit-compose-label">模型</span><ModelPicker className="aikit-model-picker" models={models} value={model} onChange={setModel} /></div>
          <PromptBox
            value={draft}
            onValueChange={setDraft}
            onSubmit={(value) => submit(value)}
            onStop={stop}
            status={phase === "researching" || phase === "writing" || phase === "responding" ? "streaming" : "idle"}
            placeholder="问点什么，或描述你正在思考的事…"
            hint={<span>AI 生成内容仅供参考</span>}
            inputProps={{ "aria-label": "输入你的问题" }}
            actions={<span className="aikit-shortcut">按 <kbd>Enter</kbd> 发送</span>}
          />
        </footer>
      </section>
    </div>
  )
}
