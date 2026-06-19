import { useEffect, useMemo, useState } from 'react'
import {
  alphabet,
  conversationMissions,
  positiveMessages,
  topicLessons,
  topics,
} from './data/lessons'
import './App.css'

function App() {
  const [studentName, setStudentName] = useState('Lizeth')
  const [draftName, setDraftName] = useState('')
  const [activeTab, setActiveTab] = useState('home')
  const [activeTopicId, setActiveTopicId] = useState(null)
  const [activityIndex, setActivityIndex] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [selectedAnswer, setSelectedAnswer] = useState('')
  const [answerState, setAnswerState] = useState('')
  const [writingAnswer, setWritingAnswer] = useState('')
  const [stars, setStars] = useState(0)
  const [completedActivities, setCompletedActivities] = useState([])
  const [completedTopicIds, setCompletedTopicIds] = useState([])
  const [activeMissionId, setActiveMissionId] = useState(null)
  const [missionTurnIndex, setMissionTurnIndex] = useState(0)
  const [completedMissionIds, setCompletedMissionIds] = useState([])
  const [clockHour, setClockHour] = useState(6)
  const [clockMinute, setClockMinute] = useState(0)
  const [clockPeriod, setClockPeriod] = useState('a.m.')
  const [autoClock, setAutoClock] = useState(false)
  const [voiceMode, setVoiceMode] = useState('Browser voice')

  const displayName = studentName || 'friend'
  const completedTopics = useMemo(
    () => topics.filter((topic) => topic.progress > 0).length,
    [],
  )
  const activeTopic = activeTopicId ? topicLessons[activeTopicId] : null
  const activeActivity = activeTopic?.activities[activityIndex]
  const topicMissions = activeTopicId ? conversationMissions[activeTopicId] || [] : []
  const activeMission = topicMissions.find((mission) => mission.id === activeMissionId)
  const activeTurn = activeMission?.turns[missionTurnIndex]
  const isLastTurn = activeMission && missionTurnIndex === activeMission.turns.length - 1
  const isLastActivity =
    activeTopic && activityIndex === activeTopic.activities.length - 1
  const isTopicCompleted = activeTopicId
    ? completedTopicIds.includes(activeTopicId)
    : false
  const completedTopicMissions = completedMissionIds.filter((id) =>
    topicMissions.some((mission) => mission.id === id),
  ).length

  useEffect(() => {
    if (!activeActivity?.clockTime) return
    const parsed = parseTime(activeActivity.clockTime)
    setClockHour(parsed.hour)
    setClockMinute(parsed.minute)
    setClockPeriod(parsed.period)
  }, [activeActivity])

  useEffect(() => {
    if (!autoClock) return undefined
    const timer = window.setInterval(() => {
      setClockMinute((current) => {
        const nextMinute = (current + 5) % 60
        if (nextMinute === 0) {
          setClockHour((hour) => (hour === 12 ? 1 : hour + 1))
        }
        return nextMinute
      })
    }, 900)
    return () => window.clearInterval(timer)
  }, [autoClock])

  function addLetter(letter) {
    setDraftName((current) => `${current}${letter}`.slice(0, 14))
    speak(letter)
  }

  function removeLetter() {
    setDraftName((current) => current.slice(0, -1))
  }

  function saveName() {
    const cleanName = draftName.trim()
    if (!cleanName) return
    const formattedName =
      cleanName.charAt(0).toUpperCase() + cleanName.slice(1).toLowerCase()
    setStudentName(formattedName)
    setDraftName('')
    speak(`Hello ${formattedName}. Welcome to Hello Lizeth dot ai.`)
  }

  async function speak(text) {
    const cleanText = personalize(text)

    try {
      const response = await fetch('/api/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText }),
      })

      if (response.ok) {
        window.speechSynthesis?.cancel()
        const audioBlob = await response.blob()
        const audioUrl = URL.createObjectURL(audioBlob)
        const audio = new Audio(audioUrl)
        setVoiceMode('Natural voice')
        audio.onended = () => URL.revokeObjectURL(audioUrl)
        await audio.play()
        return
      }
    } catch {
      setVoiceMode('Browser voice')
    }

    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.lang = 'en-US'
    utterance.rate = 0.75
    setVoiceMode('Browser voice')
    window.speechSynthesis.speak(utterance)
  }

  function personalize(text) {
    return text.replaceAll('{name}', displayName)
  }

  function openTopic(topicId) {
    if (!topicLessons[topicId]) return
    if (completedTopicIds.includes(topicId)) return
    setActiveTopicId(topicId)
    setActivityIndex(0)
    setFeedback(personalize(topicLessons[topicId].intro))
    setActiveMissionId(null)
    setActiveTab('topic')
    speak(topicLessons[topicId].intro)
  }

  function answerActivity(option) {
    if (!activeTopic || !activeActivity) return
    setSelectedAnswer(option)

    const cleanOption = option.trim().toLowerCase().replace(/\.$/, '')
    const cleanAnswer = activeActivity.answer.trim().toLowerCase().replace(/\.$/, '')

    if (cleanOption === cleanAnswer) {
      const message =
        positiveMessages[Math.floor(Math.random() * positiveMessages.length)]
      const activityKey = `${activeTopicId}-${activityIndex}`
      setStars((current) => current + 1)
      setCompletedActivities((current) =>
        current.includes(activityKey) ? current : [...current, activityKey],
      )
      setAnswerState('correct')
      if (isLastActivity) {
        const finalMessage = `Congratulations, ${displayName}! You completed the ${activeTopic.title} activity pack. You earned ${stars + 1} stars.`
        setCompletedTopicIds((current) =>
          current.includes(activeTopicId) ? current : [...current, activeTopicId],
        )
        setFeedback(finalMessage)
        speak(finalMessage)
        return
      }

      const successMessage = `${personalize(message)} You completed another ${activeTopic.title} activity.`
      setFeedback(successMessage)
      speak(successMessage)
      return
    }

    setFeedback('Try again, you can do it.')
    setAnswerState('incorrect')
    speak('Try again, you can do it.')
  }

  function parseTime(time) {
    const [clock, period = 'a.m.'] = time.split(' ')
    const [hour, minute] = clock.split(':').map(Number)
    return { hour, minute, period }
  }

  function formatClockTime() {
    return `${clockHour}:${String(clockMinute).padStart(2, '0')} ${clockPeriod}`
  }

  function checkClockAnswer() {
    answerActivity(formatClockTime())
  }

  function submitWritingAnswer() {
    answerActivity(writingAnswer)
  }

  function nextActivity() {
    if (!activeTopic) return
    if (isLastActivity || isTopicCompleted) {
      const finalMessage = `Great work, ${displayName}. This ${activeTopic.title} pack is finished.`
      setFeedback(finalMessage)
      speak(finalMessage)
      return
    }
    setFeedback('')
    setSelectedAnswer('')
    setAnswerState('')
    setWritingAnswer('')
    setActivityIndex((current) => current + 1)
  }

  function openConversationMission(missionId) {
    const mission = topicMissions.find((item) => item.id === missionId)
    if (!mission || completedMissionIds.includes(missionId)) return
    setActiveMissionId(missionId)
    setMissionTurnIndex(0)
    setSelectedAnswer('')
    setAnswerState('')
    setFeedback(personalize(mission.intro))
    speak(mission.intro)
  }

  function closeConversationMission() {
    setActiveMissionId(null)
    setMissionTurnIndex(0)
    setSelectedAnswer('')
    setAnswerState('')
    setFeedback('')
  }

  function answerConversation(option) {
    if (!activeMission || !activeTurn) return
    setSelectedAnswer(option)

    const cleanOption = option.trim().toLowerCase().replace(/\.$/, '')
    const cleanAnswer = activeTurn.answer.trim().toLowerCase().replace(/\.$/, '')

    if (cleanOption !== cleanAnswer) {
      setAnswerState('incorrect')
      setFeedback('Try again, you can do it.')
      speak('Try again, you can do it.')
      return
    }

    setAnswerState('correct')
    setStars((current) => current + 1)

    if (isLastTurn) {
      const doneMessage = `Congratulations, ${displayName}! You completed the ${activeMission.title} mission.`
      setCompletedMissionIds((current) =>
        current.includes(activeMission.id) ? current : [...current, activeMission.id],
      )
      setFeedback(doneMessage)
      speak(doneMessage)
      return
    }

    const message =
      positiveMessages[Math.floor(Math.random() * positiveMessages.length)]
    setFeedback(`${personalize(message)} Go to the next turn.`)
    speak(`${personalize(message)} Go to the next turn.`)
  }

  function nextConversationTurn() {
    if (!activeMission || isLastTurn || answerState !== 'correct') return
    setMissionTurnIndex((current) => current + 1)
    setSelectedAnswer('')
    setAnswerState('')
    setFeedback('')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img src="/assets/avatar.png" alt="Hello Lizeth.ai avatar" />
          <div>
            <strong>Hello Lizeth.ai</strong>
            <span>Your English friend</span>
          </div>
        </div>

        <nav className="tabs" aria-label="Main navigation">
          {['home', 'topics', 'name'].map((tab) => (
            <button
              className={activeTab === tab ? 'active' : ''}
              key={tab}
              onClick={() => setActiveTab(tab)}
              type="button"
            >
              {tab === 'home' ? 'Home' : tab === 'topics' ? 'Topics' : 'Name'}
            </button>
          ))}
        </nav>
      </header>

      {activeTab === 'topic' && activeTopic && activeActivity && (
        <section className="content-panel lesson-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{activeActivity.type}</span>
              <h2>{activeTopic.title}</h2>
            </div>
            <p>{stars} stars earned</p>
          </div>

          <button className="secondary" onClick={() => setActiveTab('topics')} type="button">
            Back to topics
          </button>

          {activeMission && activeTurn ? (
            <div className="mission-card conversation-player">
              <span className="mission-label">Conversation Mission</span>
              <span className="activity-count">
                Turn {missionTurnIndex + 1} of {activeMission.turns.length}
              </span>
              <h3>{activeMission.title}</h3>

              <div className="dialogue-line">
                <span>{activeTurn.speaker}</span>
                <strong>{personalize(activeTurn.line)}</strong>
              </div>

              <p>{activeTurn.prompt}</p>

              <div className="activity-actions">
                <button onClick={() => speak(activeTurn.line)} type="button">
                  Listen
                </button>
                <button
                  className="secondary"
                  disabled={answerState !== 'correct' || isLastTurn}
                  onClick={nextConversationTurn}
                  type="button"
                >
                  {isLastTurn ? 'Mission finished' : 'Next turn'}
                </button>
                <button className="secondary" onClick={closeConversationMission} type="button">
                  Back to missions
                </button>
              </div>

              <div className="answer-grid">
                {activeTurn.options.map((option) => (
                  <button
                    className={
                      selectedAnswer === option && answerState
                        ? `answer-${answerState}`
                        : ''
                    }
                    key={option}
                    onClick={() => answerConversation(option)}
                    type="button"
                  >
                    {option}
                  </button>
                ))}
              </div>

              {feedback && (
                <div className={`feedback-card ${answerState ? `feedback-${answerState}` : ''}`}>
                  {feedback}
                </div>
              )}
            </div>
          ) : (
          <div className="mission-card">
            <span className="mission-label">Mission: {activeActivity.mission}</span>
            <span className="activity-count">
              Activity {activityIndex + 1} of {activeTopic.activities.length}
            </span>
            {isTopicCompleted && (
              <div className="completion-card">
                <strong>Congratulations, {displayName}!</strong>
                <span>You completed the {activeTopic.title} activity pack.</span>
              </div>
            )}
            {activeActivity.passage && (
              <div className="reading-passage">{personalize(activeActivity.passage)}</div>
            )}
            <h3>{personalize(activeActivity.prompt)}</h3>
            <p>{activeTopic.support}</p>
            {activeActivity.hint && <p className="hint-text">Hint: {activeActivity.hint}</p>}

            {activeActivity.type === 'Clock' && (
              <AnalogClock
                autoClock={autoClock}
                clockHour={clockHour}
                clockMinute={clockMinute}
                clockPeriod={clockPeriod}
                setAutoClock={setAutoClock}
                setClockHour={setClockHour}
                setClockMinute={setClockMinute}
                setClockPeriod={setClockPeriod}
              />
            )}

            {activeActivity.type === 'Clock' && <ClockReadingGuide />}

            {activeTopicId === 'daily-routines' && (
              <RoutineVisuals
                answer={activeActivity.answer}
                clockTime={activeActivity.clockTime}
                prompt={activeActivity.prompt}
              />
            )}

            <div className="activity-actions">
              <button onClick={() => speak(activeActivity.say)} type="button">
                Listen
              </button>
              <button
                className="secondary"
                disabled={answerState !== 'correct' || isLastActivity || isTopicCompleted}
                onClick={nextActivity}
                type="button"
              >
                {isLastActivity || isTopicCompleted
                  ? 'Pack finished'
                  : answerState === 'correct'
                    ? 'Next activity'
                    : 'Answer first'}
              </button>
            </div>

            {activeActivity.type === 'Clock' && activeActivity.mode === 'move' ? (
              <div className="writing-box">
                <input aria-label="Selected clock time" readOnly value={formatClockTime()} />
                <button onClick={checkClockAnswer} type="button">
                  Check clock
                </button>
              </div>
            ) : activeActivity.type === 'Writing' ? (
              <div className="writing-box">
                <input
                  aria-label="Writing answer"
                  className={answerState ? `answer-${answerState}` : ''}
                  onChange={(event) => setWritingAnswer(event.target.value)}
                  placeholder="Write your answer here"
                  value={writingAnswer}
                />
                <button onClick={submitWritingAnswer} type="button">
                  Check
                </button>
              </div>
            ) : (
              <div className="answer-grid">
                {activeActivity.options.map((option) => (
                  <button
                    className={
                      selectedAnswer === option && answerState
                        ? `answer-${answerState}`
                        : ''
                    }
                    key={option}
                    onClick={() => answerActivity(option)}
                    type="button"
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}

            {feedback && (
              <div className={`feedback-card ${answerState ? `feedback-${answerState}` : ''}`}>
                {feedback}
              </div>
            )}
          </div>
          )}

          {topicMissions.length > 0 && !activeMission && (
            <section className="conversation-section">
              <div className="section-heading compact-heading">
                <div>
                  <span className="eyebrow">Conversation Missions</span>
                  <h2>Practice real situations</h2>
                </div>
                <p>
                  {completedTopicMissions} of {topicMissions.length} completed
                </p>
              </div>

              <div className="mission-grid">
                {topicMissions.map((mission) => {
                  const completed = completedMissionIds.includes(mission.id)
                  return (
                    <article className={completed ? 'small-mission completed' : 'small-mission'} key={mission.id}>
                      <h3>{mission.title}</h3>
                      <p>{mission.turns.length} turns</p>
                      <button
                        disabled={completed}
                        onClick={() => openConversationMission(mission.id)}
                        type="button"
                      >
                        {completed ? 'Completed' : 'Start mission'}
                      </button>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          <aside className="mini-memory">
            You completed {completedActivities.length} activities and {completedMissionIds.length} missions today.
          </aside>

          {activeTopic?.champion && completedTopicMissions === topicMissions.length && (
            <section className="certificate-card">
              <strong>Congratulations, {displayName}!</strong>
              <span>You completed {activeTopic.title}.</span>
              <p>🏆 {activeTopic.champion}</p>
              <p>{stars} stars earned · {completedTopicMissions} missions completed</p>
            </section>
          )}
        </section>
      )}

      {activeTab === 'home' && (
        <section className="hero-panel">
          <div className="hero-copy">
            <span className="eyebrow">Learning session</span>
            <h1>Hello, {displayName}.</h1>
            <p>
              Let's practice English with friendly missions, voice support, and
              small steps made for confidence.
            </p>
            <div className="hero-actions">
              <button onClick={() => setActiveTab('topics')} type="button">
                Start learning
              </button>
              <button className="secondary" onClick={() => setActiveTab('name')} type="button">
                Change name
              </button>
            </div>
          </div>

          <aside className="assistant-card">
            <img src="/assets/avatar.png" alt="" />
            <div>
              <strong>Hi {displayName}!</strong>
              <p>Vamos a practicar juntas. I am with you.</p>
              <span className="voice-badge">{voiceMode}</span>
            </div>
            <button onClick={() => speak(`Hi ${displayName}. Let's practice together.`)} type="button">
              Listen
            </button>
          </aside>
        </section>
      )}

      {activeTab === 'topics' && (
        <section className="content-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Topics</span>
              <h2>Choose a learning topic</h2>
            </div>
            <p>{completedTopics} topics started today</p>
          </div>

          <div className="topic-grid">
            {topics.map((topic) => (
              <article className="topic-card" key={topic.id}>
                <span className="topic-icon">{topic.icon}</span>
                <h3>{topic.name}</h3>
                <p>{topic.status}</p>
                <div className="progress-track" aria-label={`${topic.name} progress`}>
                  <span style={{ width: `${topic.progress}%` }} />
                </div>
                <button
                  disabled={topic.status !== 'Ready' || completedTopicIds.includes(topic.id)}
                  onClick={() => openTopic(topic.id)}
                  type="button"
                >
                  {completedTopicIds.includes(topic.id)
                    ? 'Completed'
                    : topic.status === 'Ready'
                      ? 'Open topic'
                      : 'Soon'}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'name' && (
        <section className="content-panel name-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Student name</span>
              <h2>Build your name</h2>
            </div>
            <p>The avatar will use this name during the session.</p>
          </div>

          <div className="name-display">{draftName || studentName}</div>
          <div className="alphabet-grid">
            {alphabet.map((letter) => (
              <button key={letter} onClick={() => addLetter(letter)} type="button">
                {letter}
              </button>
            ))}
          </div>
          <div className="name-actions">
            <button className="secondary" onClick={removeLetter} type="button">
              Delete
            </button>
            <button onClick={saveName} type="button">
              Save name
            </button>
          </div>
        </section>
      )}
    </main>
  )
}

const routineVisuals = [
  { key: 'wake', label: 'Wake up', mark: '6' },
  { key: 'brush', label: 'Brush teeth', mark: 'Teeth' },
  { key: 'shower', label: 'Shower', mark: 'Water' },
  { key: 'dressed', label: 'Get dressed', mark: 'Shirt' },
  { key: 'breakfast', label: 'Breakfast', mark: 'Food' },
  { key: 'school', label: 'School', mark: 'ABC' },
  { key: 'lunch', label: 'Lunch', mark: 'Noon' },
  { key: 'homework', label: 'Homework', mark: 'Book' },
  { key: 'play', label: 'Play', mark: 'Fun' },
  { key: 'dinner', label: 'Dinner', mark: '6' },
  { key: 'watch', label: 'Watch TV', mark: 'TV' },
  { key: 'bed', label: 'Go to bed', mark: 'Moon' },
]

function RoutineVisuals({ answer, clockTime, prompt }) {
  const source = `${answer || ''} ${prompt || ''}`.toLowerCase()
  const selected =
    routineVisuals.find((item) => source.includes(item.key)) ||
    routineVisuals.find((item) => source.includes('teeth') && item.key === 'brush') ||
    routineVisuals.find((item) => source.includes('go to bed') && item.key === 'bed') ||
    routineVisuals.find((item) => source.includes('tv') && item.key === 'watch') ||
    routineVisuals[0]

  return (
    <div className="routine-visual-strip" aria-label="Routine visual support">
      <div className={`routine-icon routine-${selected.key}`}>
        <span>{selected.mark}</span>
      </div>
      <div>
        <strong>{selected.label}</strong>
        <p>{clockTime || 'Daily routine'}</p>
      </div>
    </div>
  )
}

const clockGuideItems = [
  { label: "o'clock", example: "It's 12:00.", color: '#ef4444' },
  { label: 'five past', example: "It's 12:05.", color: '#f97316' },
  { label: 'ten past', example: "It's 1:10.", color: '#f59e0b' },
  { label: 'quarter past', example: "It's 3:15.", color: '#eab308' },
  { label: 'twenty past', example: "It's 4:20.", color: '#22c55e' },
  { label: 'twenty-five past', example: "It's 5:25.", color: '#0ea5e9' },
  { label: 'half past', example: "It's 6:30.", color: '#7c3aed' },
  { label: 'twenty-five to', example: "It's 7:35.", color: '#ec4899' },
  { label: 'twenty to', example: "It's 8:40.", color: '#ef4444' },
  { label: 'quarter to', example: "It's 9:45.", color: '#f97316' },
  { label: 'ten to', example: "It's 10:50.", color: '#eab308' },
  { label: 'five to', example: "It's 11:55.", color: '#16a34a' },
]

function ClockReadingGuide() {
  return (
    <section className="clock-guide" aria-label="How to read an analog clock">
      <div className="guide-intro">
        <span className="eyebrow">What time is it?</span>
        <h3>How to read the clock</h3>
        <p>
          The short hand shows the hour. The long hand shows the minutes.
          From 12 to 6 we say <strong>past</strong>. From 6 to 12 we say <strong>to</strong>.
        </p>
      </div>

      <div className="guide-map">
        {clockGuideItems.map((item, index) => (
          <div className="guide-item" key={item.label}>
            <span style={{ background: item.color }}>{index === 0 ? 12 : index}</span>
            <strong style={{ color: item.color }}>{item.label}</strong>
            <small>{item.example}</small>
          </div>
        ))}
      </div>

      <div className="guide-examples">
        <strong>Examples</strong>
        <p>2:00 - It's two o'clock.</p>
        <p>2:15 - It's quarter past two.</p>
        <p>2:30 - It's half past two.</p>
        <p>2:45 - It's quarter to three.</p>
      </div>
    </section>
  )
}

function AnalogClock({
  autoClock,
  clockHour,
  clockMinute,
  clockPeriod,
  setAutoClock,
  setClockHour,
  setClockMinute,
  setClockPeriod,
}) {
  const hourRotation = ((clockHour % 12) + clockMinute / 60) * 30
  const minuteRotation = clockMinute * 6
  const numbers = Array.from({ length: 12 }, (_, index) => index + 1)
  const ticks = Array.from({ length: 60 }, (_, index) => index)

  return (
    <section className="clock-zone" aria-label="Interactive clock">
      <div className="analog-clock">
        {ticks.map((tick) => (
          <span
            className={tick % 5 === 0 ? 'clock-tick hour-tick' : 'clock-tick'}
            key={tick}
            style={{ transform: `rotate(${tick * 6}deg) translateY(-136px)` }}
          />
        ))}
        {numbers.map((number) => {
          const angle = number * 30
          return (
            <span
              className="clock-number"
              key={number}
              style={{
                transform: `rotate(${angle}deg) translateY(-116px) rotate(-${angle}deg)`,
              }}
            >
              {number}
            </span>
          )
        })}
        <span className="clock-hand hour-hand" style={{ transform: `rotate(${hourRotation}deg)` }} />
        <span className="clock-hand minute-hand" style={{ transform: `rotate(${minuteRotation}deg)` }} />
        <span className="clock-center" />
      </div>

      <div className="clock-controls">
        <label>
          Hour
          <input
            max="12"
            min="1"
            onChange={(event) => setClockHour(Number(event.target.value))}
            type="range"
            value={clockHour}
          />
          <strong>{clockHour}</strong>
        </label>
        <label>
          Minutes
          <input
            max="55"
            min="0"
            onChange={(event) => setClockMinute(Number(event.target.value))}
            step="5"
            type="range"
            value={clockMinute}
          />
          <strong>{String(clockMinute).padStart(2, '0')}</strong>
        </label>
        <div className="period-controls">
          <button
            className={clockPeriod === 'a.m.' ? 'active' : 'secondary'}
            onClick={() => setClockPeriod('a.m.')}
            type="button"
          >
            a.m.
          </button>
          <button
            className={clockPeriod === 'p.m.' ? 'active' : 'secondary'}
            onClick={() => setClockPeriod('p.m.')}
            type="button"
          >
            p.m.
          </button>
          <button className="secondary" onClick={() => setAutoClock((current) => !current)} type="button">
            {autoClock ? 'Stop clock' : 'Auto clock'}
          </button>
        </div>
      </div>
    </section>
  )
}

export default App
