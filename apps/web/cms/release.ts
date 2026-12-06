/**
 * RELEASE SWITCH (developer only).
 *
 * Studio screens listed here show a "Coming soon" page to everyone who signs in, administrators included.
 * This hides the screen; it does not change any data or the public website.
 *
 *   To hold a screen:   add its name, for example  ['services', 'projects']
 *   To open it again:   delete its name from the list
 *   Then commit, push and deploy (see docs/OPERATIONS.md, "Changing what is released").
 *
 * Names you can use: editor, text, services, projects, jobs, settings, media, applications, inquiries, team.
 * (The Dashboard always stays open.) Your own computer shows every screen.
 */
export type StudioScreen='editor'|'text'|'services'|'projects'|'jobs'|'settings'|'media'|'applications'|'inquiries'|'team';
// export const comingSoon:StudioScreen[]=[];
// export const comingSoon:StudioScreen[]=['editor','text','services','projects','jobs','settings','media','applications','inquiries','team'];
export const comingSoon:StudioScreen[]=['projects','jobs','settings','applications','inquiries'];