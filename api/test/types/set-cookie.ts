// One Set-Cookie header: the name=value pair to send back, then its attributes.
export interface SetCookie {
  pair: string;
  attributes: string[];
}
