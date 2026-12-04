import { useCallback, useEffect, useRef, useState } from "react"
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
  if (question.includes("useEffect") || question.includes("代码")) return `可以把 **useEffect** 理解成 React 组件和外部系统之间的同步工具。组件完成渲染后，React 会运行 effect；当依赖项变化时，会先执行上一次返回的清理函数，再运行新一轮 effect。理解这个先后顺序，是避免重复订阅和旧请求覆盖新结果的关键。\n\n### 常见用法\n\n- **依赖数组为空**：组件挂载后运行一次，卸载时执行清理函数。\n- **依赖数组有值**：依赖中的任意值变化后重新运行，适合同步订阅或请求。\n- **返回清理函数**：取消事件监听、计时器、订阅，或让过期请求失效。\n\n### 一个简单例子\n\n\`\`\`tsx\nuseEffect(() => {\n  const onResize = () => setWidth(window.innerWidth)\n  window.addEventListener("resize", onResize)\n  return () => window.removeEventListener("resize", onResize)\n}, [])\n\`\`\`\n\n这里的清理函数保证组件离开页面后不会继续监听窗口变化。开发模式下，React 可能会额外执行一次 setup 和 cleanup 来帮助发现副作用问题，因此清理逻辑应该和 setup 一一对应。\n\n如果逻辑只是在计算新状态，通常直接在渲染中计算即可，不需要额外的 effect；如果是响应用户点击，则优先放在事件处理函数里。这样可以减少不必要的渲染，也让数据流更容易追踪。`
  if (question.includes("润色") || question.includes("发布")) return `为每个好想法，找到更简单的实现方式。\n\n我们很高兴推出全新的体验：从灵感整理到行动计划，让每一步都更清晰、更容易开始。无论你正在记录一个突然冒出的点子，还是准备推进一项重要计划，都可以在这里把零散思路整理成看得见的下一步。\n\n打开应用，写下你现在最想解决的问题。AI 助手会陪你梳理重点、补全计划，并把复杂任务拆成更容易完成的小步骤。少一点反复切换，多一点清楚的进展。\n\n现在就试试看，把你的下一个想法变成真实进展。\n\n这版文字保持了轻快、明确的语气，适合放在产品发布页或应用内公告。如果希望更突出效率、协作或隐私保护，我也可以根据受众和品牌风格再提供几个方向。`
  return `当然可以。把一个新想法变成可执行计划，可以先从「目标、用户、验证」三个方向逐步收敛。重点不是一开始就把所有细节想清楚，而是先找到最值得验证的部分，用一个小行动换回真实信息。\n\n### 一个轻量的梳理框架\n\n1. **描述目标**：用一句话说明你想解决什么问题，以及希望带来什么改变。尽量写结果，而不是先写功能清单。\n2. **明确用户**：列出最需要这个方案的人群，补充他们目前是怎么应对的，以及现有做法哪里不够顺手。\n3. **提出假设**：写下你认为成立、但还需要验证的关键判断，例如用户是否经常遇到这个问题、是否愿意尝试新方案。\n4. **设计最小验证**：选择一件一周内能完成的小实验，收集真实反馈。可以先访谈几位目标用户、制作一张简单原型，或手动完成一次服务流程。\n5. **约定判断标准**：提前决定什么结果代表值得继续，什么结果说明需要调整方向，避免只挑支持原想法的信息。\n\n### 接下来可以这样开始\n\n先写下「我想帮助谁，在什么情况下，更轻松地完成什么事」。然后找出这句话里最不确定的一处，把它改写成一个可以通过观察或交流回答的问题。\n\n你可以先告诉我这个想法是什么、目前最担心哪一点，我会和你一起把它拆成清晰的验证步骤、负责人和时间安排。`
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
  const conversationRef = useRef<HTMLDivElement>(null)
  const followingRef = useRef(true)
  const lastScrollTopRef = useRef(0)

  // Observe rendered height: StreamingResponse reveals text without updating this page.
  const observeConversation = useCallback((content: HTMLDivElement | null) => {
    const viewport = conversationRef.current
    if (!content || !viewport) return

    const followLatest = () => {
      if (!followingRef.current) return
      viewport.scrollTop = viewport.scrollHeight
      lastScrollTopRef.current = viewport.scrollTop
    }
    const observer = new ResizeObserver(followLatest)
    observer.observe(content)
    observer.observe(viewport)
    followLatest()
    return () => observer.disconnect()
  }, [])

  const handleConversationScroll = () => {
    const viewport = conversationRef.current
    if (!viewport) return
    const { scrollTop, scrollHeight, clientHeight } = viewport
    // Even a small upward scroll pauses following; scrolling back near the end resumes it.
    if (scrollTop < lastScrollTopRef.current) {
      followingRef.current = false
    } else if (scrollHeight - clientHeight - scrollTop <= 24) {
      followingRef.current = true
    }
    lastScrollTopRef.current = scrollTop
  }

  useEffect(() => {
    if (phase !== "researching" && phase !== "writing" && phase !== "responding") return
    const next: Phase = phase === "researching" ? "writing" : phase === "writing" ? "responding" : "done"
    const responseLength = turns[turns.length - 1]?.reply.trim().split(/\s+/).length ?? 0
    const responseDuration = Math.min(18000, Math.max(6500, responseLength * 220))
    const timer = window.setTimeout(() => setPhase(next), phase === "responding" ? responseDuration : 750)
    return () => window.clearTimeout(timer)
  }, [phase, request, turns])

  useEffect(() => {
    if (phase !== "researching" && phase !== "writing" && phase !== "responding") return
    const interval = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 250)
    return () => window.clearInterval(interval)
  }, [phase, startedAt])

  const submit = (value: string) => {
    if (!value.trim() || phase === "researching" || phase === "writing" || phase === "responding") return
    followingRef.current = true
    const nextRequest = request + 1
    setTurns((current) => [...current, { id: nextRequest, prompt: value.trim(), reply: responseFor(value), model }])
    setStartedAt(Date.now())
    setElapsed(0)
    setRequest(nextRequest)
    setPhase("researching")
  }

  const stop = () => setPhase("done")

  const reset = () => {
    followingRef.current = true
    lastScrollTopRef.current = 0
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

        <div ref={conversationRef} className="aikit-conversation" onScroll={handleConversationScroll}>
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
              <motion.div ref={observeConversation} key="conversation" className="aikit-turn-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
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
