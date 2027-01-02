'use client'
import type { ImgHTMLAttributes } from 'react'

/** The main photo of a page, loaded first. A client component on purpose: written in a server page, every link to that page makes the browser download the photo ahead of time, even on other pages. */
export const EagerImg = ({ alt = '', ...p }: ImgHTMLAttributes<HTMLImageElement>) => <img alt={alt} fetchPriority="high" {...p} />
