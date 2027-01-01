// a module can only export names it lists: a new import from 'react' in src/react.tagify.js needs its name here
export const { memo, useState, useEffect, useRef, useCallback, createElement, isValidElement } = window.React
