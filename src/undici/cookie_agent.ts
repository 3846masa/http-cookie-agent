import { Agent } from 'undici';

import type { CookieOptions } from '../cookie_options';

import { createCookieInterceptor } from './create_cookie_interceptor';

type CookieAgentOptions = Agent.Options & {
  cookies?: CookieOptions | undefined;
};

class CookieAgent extends Agent {
  constructor({ cookies: cookieOpts, ...agentOpts }: CookieAgentOptions) {
    super({ ...agentOpts });

    if (cookieOpts != null) {
      const dispatcher = this.compose(createCookieInterceptor(cookieOpts));
      this.dispatch = dispatcher.dispatch.bind(dispatcher);
    }
  }
}

export { CookieAgent };
