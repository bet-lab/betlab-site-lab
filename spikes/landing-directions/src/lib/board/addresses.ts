// The addresses in what somebody wrote (an answer to a request), told apart from the words around them.

/** The text in pieces: words, an address, words, an address, … (the odd ones are addresses). Only plain characters
 * belong to an address: a Korean ending follows it without a space, and a full stop or a bracket is the sentence's, as
 * is a comma with the next address after it. */
export const addressesIn = (text: string): string[] => text.split(/(https?:\/\/(?:(?!,https?:\/\/)[\w\-.~:/?#@!$&*+,;=%])*[\w\-~/#=&%+])/);
