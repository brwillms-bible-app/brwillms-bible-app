# Book hub Go Deeper: phone-first plan (2027-01-02)

Branch `preview/go-deeper-20270102`, from `preview/home-books-polish-20270102` @ cf19dd0c.

## The bug

On the phone book hub, opening Go Deeper at the bottom lists every prompt at once. Measured on a production build at 390x844, page height with Go Deeper closed -> open:

| Book | Prompts | Closed | Open |
|---|---|---|---|
| Genesis | 76 | 2785 | 15341 |
| Numbers | 61 | 2826 | 13701 |
| John | 50 | 2842 | 10784 |
| Deuteronomy | 37 | 2845 | 10726 |
| 1 Samuel | 28 | 2914 | 8964 |

11 of 66 books grow past 5000px when Go Deeper is opened. On wide screens the Go Deeper view is clipped by `overflow: hidden` with no inner scroll and no pager, so most prompts cannot be reached (2048x640 1 Samuel: 1 of 28 fully visible; Genesis: 1 of 76).

## Plan

Phone and tablet (<1200):
- Go Deeper becomes a framed card like About, closed by default, with a one-line count ("32 questions and points").
- Opened, it shows a short intro and up to three labeled sections, each with the shared plus/minus circle, one open at a time:
  1. What we learn in {book} (objectives)
  2. Questions about the whole book (book-level prompts)
  3. Questions for each scene (scene prompts, story order)
- The first section starts open. Long lists show 3 prompts per page with filled Previous / Next buttons and "1-3 of 27".
- A clear "End of {book}" line closes the page above the footer.
- Sections a book does not have are left out. Books with no prompts keep the coming-soon note.

Wide (>=1200):
- The Go Deeper view shows the section list on the left of the canvas and the open section on the right, in columns, paged to fit the height. No outer scroll (gate 2048x640), no clipped prompts.

Mockups: `/workspace/emmaus-qa/go-deeper-20270102/mockup/mockup-p-closed.png`, `mockup-p-open.png`, `mockup-p-scenes.png`, `mockup-wide.png`.
