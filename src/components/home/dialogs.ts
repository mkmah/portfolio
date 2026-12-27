import { CV_LINES } from '~/data/profile'
import { searchCv } from '~/lib/cvSearch'

/** Opens "More projects" and "Ask my CV". Returns a way to open one by its id. */
export function mountDialogs(signal: AbortSignal) {
  const open = (id: string) => {
    const dialog = document.getElementById(id) as HTMLDialogElement
    if (!dialog.open) dialog.showModal()
  }
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target as Element
      const opener = target.closest<HTMLElement>('[data-open], a[href="/#ask"], a[href="#ask"]')
      if (opener) {
        event.preventDefault()
        open(opener.dataset.open ?? 'ask')
        if (opener.dataset.open === 'tools') pointAt(opener.dataset.group)
      } else if (target.closest('[data-close], dialog a[href^="#"]') || target.tagName === 'DIALOG') {
        // A click on the dialog itself, and not on anything in it, is a click beside it.
        target.closest('dialog')!.close()
      }
    },
    // Ahead of Astro's router, which would follow the link to #ask.
    { signal, capture: true }
  )
  answerQuestions(signal)
  return open
}

/** Shows one group of tools brighter than the others, or all of them alike. */
function pointAt(group?: string) {
  document.querySelectorAll('#tools > ul > li').forEach((item, i) => {
    item.classList.toggle('on', String(i) === group)
    if (String(i) === group) item.scrollIntoView({ block: 'nearest' })
  })
}

function answerQuestions(signal: AbortSignal) {
  const dialog = document.getElementById('ask')!
  const input = dialog.querySelector('input')!
  const answers = dialog.querySelector('.answers')!

  const answer = (question: string) => {
    const asked = document.createElement('p')
    asked.className = 'asked'
    asked.textContent = question
    const replies = searchCv(question).map(({ line }) => {
      const reply = document.createElement('blockquote')
      const from = document.createElement('cite')
      from.textContent = CV_LINES[line].from
      reply.append(CV_LINES[line].text, from)
      return reply
    })
    if (!replies.length) {
      const reply = document.createElement('blockquote')
      reply.innerHTML = 'My CV doesn\'t cover that. <a href="#contact">Ask me directly</a>.'
      replies.push(reply)
    }
    answers.replaceChildren(asked, ...replies)
  }

  dialog.querySelector('form')!.addEventListener(
    'submit',
    (event) => {
      event.preventDefault()
      const question = input.value.trim()
      if (!question) return
      answer(question)
      input.value = ''
    },
    { signal }
  )
  for (const button of dialog.querySelectorAll('.questions button')) {
    button.addEventListener('click', () => answer(button.textContent!.trim()), { signal })
  }
}
