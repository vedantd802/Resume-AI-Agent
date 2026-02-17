# TODO: Implement Interview Advancement History Feature

## Task Summary
Store resumes that advanced to interview so users can view them in a history section even after logging out and back in.

## Backend Changes (main.py)
- [ ] 1. Add JSON file path constant for interview history storage
- [ ] 2. Create helper functions to load/save interview history
- [ ] 3. Add endpoint to save candidate to interview history
- [ ] 4. Add endpoint to get interview history
- [ ] 5. Modify upload endpoint to automatically save candidates who advance to interview

## Frontend Changes (App.js)
- [ ] 1. Add state for interview history
- [ ] 2. Add fetch function for interview history
- [ ] 3. Add tab switching between "Job Descriptions" and "Interviews" in history modal
- [ ] 4. Display interview candidates in the new tab
- [ ] 5. Load interview history on component mount

## Testing
- [ ] Test that resumes advancing to interview are saved
- [ ] Test that history persists after page refresh
- [ ] Test that history shows in the history modal
