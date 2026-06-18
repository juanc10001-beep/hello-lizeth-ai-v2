import { useMemo, useState } from 'react'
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

  function speak(text) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(personalize(text))
    utterance.lang = 'en-US'
    utterance.rate = 0.85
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

            {activeActivity.type === 'Writing' ? (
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
                  {completedMissionIds.filter((id) =>
                    topicMissions.some((mission) => mission.id === id),
                  ).length}{' '}
                  of {topicMissions.length} completed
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

export default App
