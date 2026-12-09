import { Connect, ConnectEventHandlers } from './index';

import {
  IFRAME_ID,
  POPUP_WIDTH,
  POPUP_HEIGHT,
  CONNECT_POPUP_HEIGHT,
  CONNECT_POPUP_WIDTH,
  ACK_EVENT,
  CANCEL_EVENT,
  URL_EVENT,
  DONE_EVENT,
  ERROR_EVENT,
  PING_EVENT,
  WINDOW_EVENT,
  ROUTE_EVENT,
  USER_EVENT,
  PLATFORM_IFRAME,
  PLATFORM_POPUP,
  STYLES_ID,
  CONNECT_SDK_VERSION,
  CLOSE_POPUP_EVENT,
} from './constants';

const defaultPopupOptions = {
  width: CONNECT_POPUP_HEIGHT,
  height: CONNECT_POPUP_WIDTH,
  top:
    window.top!.outerHeight / 2 +
    window.top!.screenY -
    CONNECT_POPUP_HEIGHT / 2,
  left:
    window.top!.outerWidth / 2 + window.top!.screenX - CONNECT_POPUP_WIDTH / 2,
};

const defaultEventHandlers: ConnectEventHandlers = {
  onLoad: () => {},
  onUser: (event) => {},
  onRoute: (event) => {},
  onDone: () => {},
  onError: (event) => {},
  onCancel: (event) => {},
};

const url = 'http://test.com';

// Simulates the browser firing the launched iframe's `load` event and returns
// the frame's window — the only window the SDK should accept messages from.
const fireIframeLoad = (frame?: HTMLIFrameElement): Window => {
  const target =
    frame || (document.getElementById(IFRAME_ID) as HTMLIFrameElement);
  (target.onload as any)();
  return target.contentWindow as Window;
};
describe('Connect', () => {
  let mockWindow;
  beforeEach(() => {
    mockWindow = {
      close: jest.fn(),
      focus: jest.fn(),
      closed: false,
      postMessage: jest.fn(),
    };
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.resetAllMocks();
    Connect.destroy();
  });

  test('should apply iframe styles', () => {
    Connect.launch(url, {
      onDone: () => {},
      onError: () => {},
      onCancel: () => {},
    });
    const styles = document.getElementById(STYLES_ID);
    expect(styles!.id).toBe(STYLES_ID);
    expect(styles!.innerHTML).toBe(`#${IFRAME_ID} {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          height: 100%;
          z-index: 10;
          background: rgba(0,0,0,0.8);
        }`);
    Connect.destroy();
  });

  test('should apply iframe styles only once if not available on document', () => {
    Connect.launch(url, {
      onDone: () => {},
      onError: () => {},
      onCancel: () => {},
    });
    let styles = document.querySelectorAll(`[id=${STYLES_ID}]`);
    expect(styles.length).toBe(1);
    expect(styles[0].id).toBe(STYLES_ID);
    expect(styles[0].innerHTML).toBe(`#${IFRAME_ID} {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          height: 100%;
          z-index: 10;
          background: rgba(0,0,0,0.8);
        }`);
    Connect.destroy();

    // Re-enable launch
    Connect.launch(url, {
      onDone: () => {},
      onError: () => {},
      onCancel: () => {},
    });
    styles = document.querySelectorAll(`[id=${STYLES_ID}]`);
    expect(styles.length).toBe(1);
    expect(styles[0].id).toBe(STYLES_ID);
    expect(styles[0].innerHTML).toBe(`#${IFRAME_ID} {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          height: 100%;
          z-index: 10;
          background: rgba(0,0,0,0.8);
        }`);
    Connect.destroy();
  });

  describe('destroy', () => {
    test('should remove iframe and meta elements', () => {
      const iframeStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
      };
      const metaStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
      };
      spyOn(document.head, 'appendChild').and.callFake(() => {});
      spyOn(document.body, 'appendChild').and.callFake(() => {});
      spyOn(window.document, 'createElement').and.callFake((element) =>
        element === 'iframe' ? iframeStub : metaStub
      );
      jest.spyOn(window, 'removeEventListener');
      Connect.launch(url, {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
      });
      Connect.destroy();

      expect(iframeStub.parentNode.removeChild).toHaveBeenCalled();
      expect(metaStub.parentNode.removeChild).toHaveBeenCalled();
    });

    test('should remove postMessage event listener', () => {
      let onMessageFn;
      spyOn(window, 'addEventListener').and.callFake((type, cb) => {
        if (type === 'message') onMessageFn = cb;
      });
      spyOn(window, 'removeEventListener');
      Connect.launch(url, {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
      });
      fireIframeLoad();
      Connect.destroy();
      expect(onMessageFn).toEqual(expect.any(Function));
      expect(window.removeEventListener).toHaveBeenCalledWith(
        'message',
        onMessageFn
      );
    });

    test('should close popup window', () => {
      spyOn(window, 'open').and.returnValue(mockWindow);
      Connect.launch(
        url,
        { onDone: () => {}, onError: () => {}, onCancel: () => {} },
        { popup: true }
      );
      Connect.destroy();
      expect(mockWindow.close).toHaveBeenCalled();
    });
  });

  describe('launch', () => {
    test('should handle popup scenario with default options', () => {
      spyOn(window, 'open').and.returnValue(mockWindow);
      const onLoad = jest.fn();
      spyOn(Connect, 'initPostMessage').and.callFake(() => {});
      Connect.launch(
        url,
        { onDone: () => {}, onError: () => {}, onCancel: () => {}, onLoad },
        { popup: true }
      );
      expect(window.open).toHaveBeenCalledWith(
        url,
        'targetWindow',
        `toolbar=no,location=no,status=no,menubar=no,width=720,height=520,top=24,left=252`
      );
      expect(onLoad).toHaveBeenCalled();
      expect(Connect.initPostMessage).toHaveBeenCalled();
    });

    test('should handle popup scenario with specified options', () => {
      spyOn(window, 'open').and.returnValue(mockWindow);
      const popupOptions = {
        width: 100,
        height: 100,
        top: 200,
        left: 200,
      };
      const onLoad = jest.fn();
      spyOn(Connect, 'initPostMessage').and.callFake(() => {});
      Connect.launch(
        url,
        { onDone: () => {}, onError: () => {}, onCancel: () => {}, onLoad },
        { popup: true, popupOptions }
      );
      expect(onLoad).toHaveBeenCalled();
      expect(window.open).toHaveBeenCalledWith(
        url,
        'targetWindow',
        `toolbar=no,location=no,status=no,menubar=no,width=${popupOptions.width},height=${popupOptions.height},top=${popupOptions.top},left=${popupOptions.left}`
      );
      expect(Connect.initPostMessage).toHaveBeenCalled();
    });

    test('should call PostMessage with redirectUrl parameter if passed as an option', () => {
      spyOn(window, 'open').and.returnValue(mockWindow);
      const popupOptions = {
        width: 100,
        height: 100,
        top: 200,
        left: 200,
      };
      const onLoad = jest.fn();
      const userEventHandlers = {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
        onLoad,
      };
      const defaultEventHandlers = { onRoute: () => {}, onUser: () => {} };
      const mergedEventHandlers = {
        ...defaultEventHandlers,
        ...userEventHandlers,
      };
      spyOn(Connect, 'initPostMessage').and.callFake(() => {});
      Connect.launch(url, mergedEventHandlers, {
        popup: true,
        popupOptions,
        redirectUrl: 'https://test.com',
      });
      expect(onLoad).toHaveBeenCalled();
      expect(window.open).toHaveBeenCalledWith(
        url,
        'targetWindow',
        `toolbar=no,location=no,status=no,menubar=no,width=${popupOptions.width},height=${popupOptions.height},top=${popupOptions.top},left=${popupOptions.left}`
      );
      expect(Connect.initPostMessage).toHaveBeenCalledWith(
        {
          popup: true,
          popupOptions,
          redirectUrl: 'https://test.com',
        },
        mergedEventHandlers
      );
    });

    test('should return error event if popup failed to open', () => {
      spyOn(window, 'open').and.returnValue(undefined);
      const onError = jest.fn();
      Connect.launch(
        url,
        { onDone: () => {}, onError, onCancel: () => {} },
        { popup: true }
      );
      expect(window.open).toHaveBeenCalled();
      expect(onError).toHaveBeenCalledWith({ reason: 'error', code: 1403 });
    });

    test('should handle iframe scenario with no overrides', () => {
      spyOn(document, 'querySelectorAll').and.callThrough();
      const iframeStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        focus: jest.fn(),
      };
      const metaStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        focus: jest.fn(),
      };
      spyOn(document.head, 'appendChild').and.callFake(() => {});
      spyOn(document.body, 'appendChild').and.callFake(() => {});
      spyOn(window.document, 'createElement').and.callFake((element) =>
        element === 'iframe' ? iframeStub : metaStub
      );
      const onLoad = jest.fn();
      const userEventHandlers = {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
        onLoad,
      };
      const defaultEventHandlers = { onRoute: () => {}, onUser: () => {} };
      const mergedEventHandlers = {
        ...defaultEventHandlers,
        ...userEventHandlers,
      };
      spyOn(Connect, 'initPostMessage').and.callFake(() => {});
      Connect.launch(url, mergedEventHandlers);
      expect(document.querySelectorAll).toHaveBeenCalledWith(
        'meta[name="viewport"]'
      );
      expect(document.createElement).toHaveBeenCalledWith('meta');
      expect(metaStub.setAttribute).toHaveBeenCalledWith('name', 'viewport');
      expect(metaStub.setAttribute).toHaveBeenCalledWith(
        'content',
        'initial-scale=1'
      );
      expect(document.head.appendChild).toHaveBeenCalledWith(metaStub);

      expect(document.createElement).toHaveBeenCalledWith('iframe');
      expect(iframeStub.src).toBe(url);
      expect(iframeStub.setAttribute).toHaveBeenCalledWith('id', IFRAME_ID);
      expect(iframeStub.setAttribute).toHaveBeenCalledWith('frameborder', '0');
      expect(iframeStub.setAttribute).toHaveBeenCalledWith('scrolling', 'no');
      expect(iframeStub.setAttribute).toHaveBeenCalledWith('role', 'dialog');
      expect(iframeStub.setAttribute).toHaveBeenCalledWith(
        'aria-hidden',
        'false'
      );
      expect(iframeStub.setAttribute).toHaveBeenCalledWith(
        'aria-modal',
        'true'
      );
      expect(iframeStub.setAttribute).toHaveBeenCalledWith(
        'title',
        'Link Financial Accounts Modal - Finicity, a Mastercard Company'
      );
      expect(iframeStub.setAttribute).toHaveBeenCalledWith(
        'aria-label',
        'Link Financial Accounts Modal - Finicity, a Mastercard Company'
      );
      expect(iframeStub.setAttribute).toHaveBeenCalledWith('tabindex', '-1');

      expect(document.body.appendChild).toHaveBeenCalledWith(iframeStub);
      iframeStub.onload();
      expect(Connect.initPostMessage).toHaveBeenCalledWith(
        {},
        mergedEventHandlers
      );
      expect(onLoad).toHaveBeenCalled();
      expect(iframeStub.focus).toHaveBeenCalled();
    });

    test('should handle iframe scenario with custom overlay and container', () => {
      const mockContainer = { appendChild: jest.fn() };
      const options = { overlay: 'gray', selector: '#container' };
      spyOn(document, 'querySelectorAll').and.callThrough();
      spyOn(document, 'querySelector').and.returnValue(mockContainer);
      const iframeStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        focus: jest.fn(),
      };
      const metaStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        focus: jest.fn(),
      };
      spyOn(document.head, 'appendChild').and.callFake(() => {});
      spyOn(document.body, 'appendChild').and.callFake(() => {});
      spyOn(window.document, 'createElement').and.callFake((element) =>
        element === 'iframe' ? iframeStub : metaStub
      );
      const onLoad = jest.fn();
      const userEventHandlers = {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
        onLoad,
      };
      const defaultEventHandlers = { onRoute: () => {}, onUser: () => {} };
      const mergedEventHandlers = {
        ...defaultEventHandlers,
        ...userEventHandlers,
      };
      spyOn(Connect, 'initPostMessage').and.callFake(() => {});
      Connect.launch(url, mergedEventHandlers, options);

      expect(iframeStub.setAttribute).toHaveBeenCalledWith(
        'style',
        'background: gray;'
      );

      expect(document.querySelector).toHaveBeenCalledWith('#container');
      expect(mockContainer.appendChild).toHaveBeenCalledWith(iframeStub);

      iframeStub.onload();
      expect(Connect.initPostMessage).toHaveBeenCalledWith(
        options,
        mergedEventHandlers
      );
      expect(onLoad).toHaveBeenCalled();
    });

    test('should handle iframe scenario with custom container as node', () => {
      const mockContainer = { appendChild: jest.fn() } as any;
      const options = { node: mockContainer };
      const iframeStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        focus: jest.fn(),
      };
      const metaStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        focus: jest.fn(),
      };
      spyOn(document.head, 'appendChild').and.callFake(() => {});
      spyOn(window.document, 'createElement').and.callFake((element) =>
        element === 'iframe' ? iframeStub : metaStub
      );
      const onLoad = jest.fn();
      const userEventHandlers = {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
        onLoad,
      };
      const defaultEventHandlers = { onRoute: () => {}, onUser: () => {} };
      const mergedEventHandlers = {
        ...defaultEventHandlers,
        ...userEventHandlers,
      };

      spyOn(Connect, 'initPostMessage').and.callFake(() => {});
      Connect.launch(url, mergedEventHandlers, options);

      expect(mockContainer.appendChild).toHaveBeenCalledWith(iframeStub);

      iframeStub.onload();
      expect(Connect.initPostMessage).toHaveBeenCalledWith(
        options,
        mergedEventHandlers
      );
      expect(onLoad).toHaveBeenCalled();
    });

    test("should log warning and append iframe to body if selector doesn't return an element", () => {
      spyOn(console, 'warn').and.callFake(() => {});
      const options = { selector: '#container' };
      spyOn(document, 'querySelectorAll').and.callThrough();
      spyOn(document, 'querySelector').and.returnValue(undefined);
      const iframeStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
      };
      const metaStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
      };
      spyOn(document.head, 'appendChild').and.callFake(() => {});
      spyOn(document.body, 'appendChild').and.callFake(() => {});
      spyOn(window.document, 'createElement').and.callFake((element) =>
        element === 'iframe' ? iframeStub : metaStub
      );
      const onLoad = jest.fn();
      spyOn(Connect, 'initPostMessage').and.callFake(() => {});
      Connect.launch(
        url,
        { onDone: () => {}, onError: () => {}, onCancel: () => {}, onLoad },
        options
      );

      expect(document.querySelector).toHaveBeenCalledWith('#container');
      expect(document.body.appendChild).toHaveBeenCalledWith(iframeStub);
      expect(console.warn).toHaveBeenCalledWith(
        `Couldn't find any elements matching "${options.selector}", appending "iframe" to "body" instead.`
      );
    });

    test('should throw error if launch is called again before calling destroy', () => {
      Connect.launch(url, {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
      });
      try {
        Connect.launch(url, {
          onDone: () => {},
          onError: () => {},
          onCancel: () => {},
        });
      } catch (e: any) {
        expect(e.message).toBe(
          'You must destroy the iframe before you can open a new one. Call "destroy()"'
        );
      }
    });
  });

  describe('initPostMessage', () => {
    test('should call postMessage every second with the expected parameters and attach postMessage event handler', () => {
      spyOn(window, 'setInterval').and.callThrough();
      spyOn(Connect, 'postMessage').and.callFake(() => {});

      Connect.initPostMessage({ selector: '#container' }, defaultEventHandlers);
      jest.advanceTimersByTime(1100);
      expect(Connect.postMessage).toHaveBeenCalledWith({
        type: PING_EVENT,
        selector: '#container',
        sdkVersion: CONNECT_SDK_VERSION,
        platform: PLATFORM_IFRAME,
        attachedEventHandlers: Object.keys(defaultEventHandlers),
        isEmbedded: true,
        isNodeAttached: false,
        overlay: undefined,
        isPopup: false,
        sdkBuildSource: 'SDK_BUILD_SOURCE',
        sdkBuildType: undefined,
      });

      Connect.initPostMessage({ popup: true }, defaultEventHandlers);
      jest.advanceTimersByTime(1100);
      expect(Connect.postMessage).toHaveBeenCalledWith({
        type: PING_EVENT,
        selector: undefined,
        sdkVersion: CONNECT_SDK_VERSION,
        platform: PLATFORM_POPUP,
        attachedEventHandlers: Object.keys(defaultEventHandlers),
        isEmbedded: false,
        isNodeAttached: false,
        overlay: undefined,
        isPopup: true,
        sdkBuildSource: 'SDK_BUILD_SOURCE',
        sdkBuildType: undefined,
      });

      // Should send onURL Event handler if present in eventHandlers
      const evHandlers = { ...defaultEventHandlers, onUrl: jest.fn() };
      Connect.initPostMessage({ selector: '#container' }, evHandlers);
      jest.advanceTimersByTime(1100);
      expect(Connect.postMessage).toHaveBeenCalledWith({
        type: PING_EVENT,
        selector: '#container',
        sdkVersion: CONNECT_SDK_VERSION,
        platform: PLATFORM_IFRAME,
        attachedEventHandlers: Object.keys(evHandlers),
        isEmbedded: true,
        isNodeAttached: false,
        overlay: undefined,
        isPopup: false,
        sdkBuildSource: 'SDK_BUILD_SOURCE',
        sdkBuildType: undefined,
      });
    });

    test('should call attach postMessage event handler and send events as expected', () => {
      let eventHandler;
      let popupMock = { close: jest.fn(), focus: jest.fn() };
      spyOn(window, 'open').and.callFake(jest.fn().mockReturnValue(popupMock));
      spyOn(window, 'addEventListener').and.callFake(
        (eventType, eh) => (eventHandler = eh)
      );
      const eventHandlers = {
        onDone: jest.fn(),
        onError: jest.fn(),
        onCancel: jest.fn(),
      };
      Connect.launch(url, eventHandlers);
      const frameWindow = fireIframeLoad();
      Connect.initPostMessage({ selector: '#container' }, defaultEventHandlers);

      expect(window.addEventListener).toHaveBeenCalled();
      spyOn(window, 'clearInterval');
      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: ACK_EVENT },
      });
      expect(window.clearInterval).toHaveBeenCalled();

      spyOn(Connect, 'openPopupWindow').and.callThrough();
      spyOn(Connect, 'destroy');
      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: URL_EVENT, url: 'http://oauth.com' },
      });
      expect(Connect.openPopupWindow).toHaveBeenCalledWith('http://oauth.com');

      const payload = { test: true };
      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: DONE_EVENT, data: payload },
      });
      expect(eventHandlers.onDone).toHaveBeenCalledWith(payload);
      expect(Connect.destroy).toHaveBeenCalledTimes(1);

      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: CANCEL_EVENT, data: payload },
      });
      expect(eventHandlers.onCancel).toHaveBeenCalledWith(payload);
      expect(Connect.destroy).toHaveBeenCalledTimes(2);

      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: ERROR_EVENT, data: payload },
      });
      expect(eventHandlers.onCancel).toHaveBeenCalledWith(payload);
      expect(Connect.destroy).toHaveBeenCalledTimes(3);

      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: ROUTE_EVENT, data: payload },
      });
      expect(eventHandlers.onCancel).toHaveBeenCalledWith(payload);
      expect(Connect.destroy).toHaveBeenCalledTimes(3);

      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: USER_EVENT, data: payload },
      });
      expect(eventHandlers.onCancel).toHaveBeenCalledWith(payload);
      expect(Connect.destroy).toHaveBeenCalledTimes(3);

      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: CLOSE_POPUP_EVENT, data: payload },
      });
      expect(popupMock.close).toHaveBeenCalled();
      expect(Connect.destroy).toHaveBeenCalledTimes(3);
    });

    test('should call attach postMessage event handler and ping Connect indefinitely for popup scenario', () => {
      let eventHandler;
      spyOn(window, 'open').and.callFake(() => mockWindow);
      spyOn(window, 'addEventListener').and.callFake(
        (eventType, eh) => (eventHandler = eh)
      );
      const eventHandlers = {
        onDone: jest.fn(),
        onError: jest.fn(),
        onCancel: jest.fn(),
      };
      Connect.launch(url, eventHandlers, { popup: true });
      Connect.initPostMessage({ popup: true }, eventHandlers);

      expect(window.addEventListener).toHaveBeenCalled();
      spyOn(window, 'clearInterval');
      eventHandler({
        origin: url,
        source: mockWindow,
        data: { type: ACK_EVENT },
      });
      expect(window.clearInterval).not.toHaveBeenCalled();
    });

    test('should call onUrl handler when present and URL_EVENT is received', () => {
      let eventHandler;
      spyOn(Connect, 'openPopupWindow').and.callThrough();
      spyOn(window, 'addEventListener').and.callFake(
        (eventType, eh) => (eventHandler = eh)
      );
      const eventHandlers = {
        onDone: jest.fn(),
        onError: jest.fn(),
        onCancel: jest.fn(),
        onUrl: jest.fn(),
      };
      Connect.launch(url, eventHandlers);
      const frameWindow = fireIframeLoad();
      Connect.initPostMessage({}, eventHandlers);

      const testUrl = 'https://example.com';
      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: URL_EVENT, url: testUrl },
      });

      expect(eventHandlers.onUrl).toHaveBeenCalledWith('OPEN', testUrl);
      expect(Connect.openPopupWindow).not.toHaveBeenCalled();
    });

    test('should call openPopupWindow when onUrl handler is not present and URL_EVENT is received', () => {
      let eventHandler;
      spyOn(window, 'addEventListener').and.callFake(
        (eventType, eh) => (eventHandler = eh)
      );
      const eventHandlers = {
        onDone: jest.fn(),
        onError: jest.fn(),
        onCancel: jest.fn(),
      };
      Connect.launch(url, eventHandlers);
      const frameWindow = fireIframeLoad();
      Connect.initPostMessage({}, eventHandlers);

      spyOn(Connect, 'openPopupWindow');

      const testUrl = 'https://example.com';
      eventHandler({
        origin: url,
        source: frameWindow,
        data: { type: URL_EVENT, url: testUrl },
      });

      expect(Connect.openPopupWindow).toHaveBeenCalledWith(testUrl);
    });

    test('should not close popup when handlePopupsManually is true and CLOSE_POPUP_EVENT is received & onURL with Close should be called', () => {
      let eventHandler;
      spyOn(window, 'open').and.callFake(() => mockWindow);
      spyOn(window, 'addEventListener').and.callFake(
        (eventType, eh) => (eventHandler = eh)
      );
      const eventHandlers = {
        onDone: jest.fn(),
        onError: jest.fn(),
        onCancel: jest.fn(),
        onUrl: jest.fn(),
      };
      Connect.launch(url, eventHandlers, { popup: true });
      Connect.initPostMessage({ popup: true }, eventHandlers);

      const mockPopupWindow = { close: jest.fn() };
      (Connect as any).popupWindow = mockPopupWindow;

      eventHandler({
        origin: url,
        source: mockWindow,
        data: { type: CLOSE_POPUP_EVENT },
      });

      expect(mockPopupWindow.close).not.toHaveBeenCalled();
      expect(eventHandlers.onUrl).toHaveBeenCalledWith('CLOSE');
    });
  });

  // USC-7023: two Connect frames on one page (e.g. two SDK copies) must not
  // starve each other. Previously any message from the Connect origin was
  // trusted, so frame A's `ack` cleared frame B's ping interval and frame B
  // raised 1412 "Invalid Implementation".
  describe('cross-window isolation (USC-7023)', () => {
    let listeners: any[];
    const deliver = (event: any) => listeners.forEach((fn) => fn(event));
    const handlers = () => ({
      onDone: jest.fn(),
      onError: jest.fn(),
      onCancel: jest.fn(),
    });

    beforeEach(() => {
      // earlier specs stub clearInterval, leaving their ping timers pending
      jest.clearAllTimers();
      listeners = [];
      spyOn(window, 'addEventListener').and.callFake((type, fn) => {
        if (type === 'message') listeners.push(fn);
      });
      spyOn(window, 'removeEventListener').and.callFake((type, fn) => {
        listeners = listeners.filter((l) => l !== fn);
      });
    });

    test('ignores an ack from another window on the Connect origin and keeps pinging', () => {
      Connect.launch(url, handlers());
      const frameWindow = fireIframeLoad();
      spyOn(Connect, 'postMessage').and.callFake(() => {});

      deliver({ origin: url, source: {}, data: { type: ACK_EVENT } });
      jest.advanceTimersByTime(1100);
      expect(Connect.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: PING_EVENT })
      );

      deliver({ origin: url, source: frameWindow, data: { type: ACK_EVENT } });
      (Connect.postMessage as any).calls.reset();
      jest.advanceTimersByTime(3000);
      expect(Connect.postMessage).not.toHaveBeenCalled();
    });

    test('ignores done, cancel and error events from another window', () => {
      const eventHandlers = handlers();
      Connect.launch(url, eventHandlers);
      fireIframeLoad();
      spyOn(Connect, 'destroy').and.callThrough();
      const foreign = {};

      deliver({ origin: url, source: foreign, data: { type: DONE_EVENT } });
      deliver({ origin: url, source: foreign, data: { type: CANCEL_EVENT } });
      deliver({ origin: url, source: foreign, data: { type: ERROR_EVENT } });

      expect(eventHandlers.onDone).not.toHaveBeenCalled();
      expect(eventHandlers.onCancel).not.toHaveBeenCalled();
      expect(eventHandlers.onError).not.toHaveBeenCalled();
      expect(Connect.destroy).not.toHaveBeenCalled();
    });

    test('ignores messages when no Connect window has loaded yet', () => {
      const eventHandlers = handlers();
      // iframe added but its `load` has not fired, so there is no target yet
      Connect.launch(url, eventHandlers);
      Connect.initPostMessage({}, eventHandlers);

      deliver({ origin: url, source: undefined, data: { type: DONE_EVENT } });

      expect(eventHandlers.onDone).not.toHaveBeenCalled();
    });

    test('destroy() stops the ping timer', () => {
      Connect.launch(url, handlers());
      fireIframeLoad();
      spyOn(Connect, 'postMessage').and.callFake(() => {});

      Connect.destroy();
      jest.advanceTimersByTime(3000);

      expect(Connect.postMessage).not.toHaveBeenCalled();
      expect(listeners.length).toBe(0);
    });

    test('a repeated initPostMessage leaves a single ping timer and listener', () => {
      spyOn(Connect, 'postMessage').and.callFake(() => {});

      Connect.initPostMessage({}, defaultEventHandlers);
      Connect.initPostMessage({}, defaultEventHandlers);
      jest.advanceTimersByTime(1000);

      expect(Connect.postMessage).toHaveBeenCalledTimes(1);
      expect(listeners.length).toBe(1);
    });

    test('two SDK copies on one page: frame A ack does not stop pings to frame B', () => {
      let copyA: any;
      let copyB: any;
      // two independent module instances = two SDK copies on one page
      jest.resetModules();
      copyA = require('./index').Connect;
      jest.resetModules();
      copyB = require('./index').Connect;
      expect(copyA).not.toBe(copyB);
      const containerA = document.createElement('div');
      const containerB = document.createElement('div');
      document.body.appendChild(containerA);
      document.body.appendChild(containerB);

      copyA.launch(url, handlers(), { node: containerA });
      copyB.launch(url, handlers(), { node: containerB });
      const frameA = fireIframeLoad(containerA.firstChild as HTMLIFrameElement);
      fireIframeLoad(containerB.firstChild as HTMLIFrameElement);
      spyOn(copyA, 'postMessage').and.callFake(() => {});
      spyOn(copyB, 'postMessage').and.callFake(() => {});

      deliver({ origin: url, source: frameA, data: { type: ACK_EVENT } });
      jest.advanceTimersByTime(1100);

      expect(copyA.postMessage).not.toHaveBeenCalled();
      expect(copyB.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({ type: PING_EVENT })
      );

      copyA.destroy();
      copyB.destroy();
      containerA.remove();
      containerB.remove();
    });
  });

  // USC-7645: Safari fires the iframe's load event on in-page back navigation inside
  // Connect, and Connect can also load a new document in the iframe. Each load must
  // re-handshake without adding listeners or ping timers; onLoad fires once per launch.
  describe('repeated iframe load events (USC-7645)', () => {
    let listeners: Set<any>;
    let iframeStub: any;

    beforeEach(() => {
      jest.clearAllTimers();
      listeners = new Set();
      spyOn(window, 'addEventListener').and.callFake((type, fn) => {
        if (type === 'message') listeners.add(fn);
      });
      spyOn(window, 'removeEventListener').and.callFake((type, fn) => {
        if (type === 'message') listeners.delete(fn);
      });
      iframeStub = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        contentWindow: { postMessage: jest.fn(), close: jest.fn() },
        focus: jest.fn(),
      };
      const metaStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
      };
      spyOn(document.head, 'appendChild').and.callFake(() => {});
      spyOn(document.body, 'appendChild').and.callFake(() => {});
      spyOn(window.document, 'createElement').and.callFake((element) =>
        element === 'iframe' ? iframeStub : metaStub
      );
    });

    const handlers = () => ({
      onDone: jest.fn(),
      onError: jest.fn(),
      onCancel: jest.fn(),
      onLoad: jest.fn(),
      onRoute: jest.fn(),
      onUser: jest.fn(),
    });
    const fromConnect = (data: any) =>
      [...listeners].forEach((fn) =>
        fn({ origin: url, source: iframeStub.contentWindow, data })
      );
    const pings = () =>
      iframeStub.contentWindow.postMessage.mock.calls.filter(
        ([data]: any[]) => data.type === PING_EVENT
      ).length;

    test('calls onLoad once and delivers each Connect event once after repeated loads', () => {
      spyOn(window, 'open').and.returnValue(mockWindow);
      const h = handlers();
      Connect.launch(url, h);

      iframeStub.onload();
      iframeStub.onload();
      iframeStub.onload();

      expect(listeners.size).toBe(1);
      fromConnect({ type: ROUTE_EVENT, data: { screen: 'x' } });
      fromConnect({ type: USER_EVENT, data: { u: 1 } });
      fromConnect({ type: URL_EVENT, url: 'https://bank.example' });
      fromConnect({ type: DONE_EVENT, data: { code: 200 } });

      expect(h.onLoad).toHaveBeenCalledTimes(1);
      expect(h.onRoute).toHaveBeenCalledTimes(1);
      expect(h.onUser).toHaveBeenCalledTimes(1);
      expect(window.open).toHaveBeenCalledTimes(1);
      expect(h.onDone).toHaveBeenCalledTimes(1);
    });

    test('runs a single ping timer after repeated loads', () => {
      Connect.launch(url, handlers());

      iframeStub.onload();
      iframeStub.onload();
      iframeStub.onload();
      jest.advanceTimersByTime(1000);

      expect(pings()).toBe(1);
    });

    test('pings again after a later load so a new Connect document is recognised', () => {
      Connect.launch(url, handlers());

      iframeStub.onload();
      jest.advanceTimersByTime(1000);
      fromConnect({ type: ACK_EVENT });
      jest.advanceTimersByTime(3000);
      expect(pings()).toBe(1);

      // A new Connect document loads in the iframe (e.g. return from a bank redirect).
      iframeStub.onload();
      jest.advanceTimersByTime(1000);
      expect(pings()).toBe(2);
    });

    test('a new launch after destroy gets onLoad and events once, and the old handlers none', () => {
      const first = handlers();
      Connect.launch(url, first);
      iframeStub.onload();
      iframeStub.onload();
      iframeStub.onload();
      Connect.destroy();
      expect(listeners.size).toBe(0);

      const second = handlers();
      Connect.launch(url, second);
      iframeStub.onload();
      fromConnect({ type: ROUTE_EVENT, data: { screen: 'y' } });

      expect(second.onLoad).toHaveBeenCalledTimes(1);
      expect(second.onRoute).toHaveBeenCalledTimes(1);
      expect(first.onRoute).not.toHaveBeenCalled();
    });

    test('a launch rejected because the iframe is still open does not make onLoad fire again', () => {
      const first = handlers();
      const second = handlers();
      Connect.launch(url, first);
      iframeStub.onload();

      expect(() => Connect.launch(url, second)).toThrow(
        'You must destroy the iframe before you can open a new one. Call "destroy()"'
      );
      iframeStub.onload();

      expect(first.onLoad).toHaveBeenCalledTimes(1);
      expect(second.onLoad).not.toHaveBeenCalled();
    });

    test('a new launch gets onLoad when the previous iframe was removed without destroy', () => {
      const first = handlers();
      Connect.launch(url, first);
      iframeStub.onload();
      iframeStub.parentNode = null;

      const second = handlers();
      Connect.launch(url, second);
      iframeStub.onload();

      expect(second.onLoad).toHaveBeenCalledTimes(1);
    });
  });

  describe('openPopupWindow', () => {
    test("should open popup window, focus on it and periodically watch if it's still open", () => {
      spyOn(window, 'open').and.callFake(() => mockWindow);
      spyOn(window, 'setInterval');
      spyOn(window, 'clearInterval');
      spyOn(Connect, 'postMessage').and.callFake(() => {});

      Connect.openPopupWindow(url);
      expect(window.open).toHaveBeenCalledWith(
        url,
        'targetWindow',
        `toolbar=no,location=no,status=no,menubar=no,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},top=84,left=212`
      );
      expect(mockWindow.focus).toHaveBeenCalled();
      expect(window.setInterval).toHaveBeenCalled();
      jest.advanceTimersByTime(1100);
      expect(window.clearInterval).not.toHaveBeenCalled();
    });

    test('should call postMessage when the popup is closed', () => {
      mockWindow.closed = true;
      spyOn(window, 'open').and.callFake(() => mockWindow);
      spyOn(window, 'setInterval').and.callThrough();
      spyOn(window, 'clearInterval');
      spyOn(Connect, 'postMessage').and.callFake(() => {});

      Connect.openPopupWindow(url);
      expect(window.open).toHaveBeenCalledWith(
        url,
        'targetWindow',
        `toolbar=no,location=no,status=no,menubar=no,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},top=84,left=212`
      );
      expect(mockWindow.focus).toHaveBeenCalled();
      expect(window.setInterval).toHaveBeenCalled();

      jest.advanceTimersByTime(1100);
      expect(window.clearInterval).toHaveBeenCalled();
      expect(Connect.postMessage).toHaveBeenCalledWith({
        type: WINDOW_EVENT,
        closed: true,
        blocked: false,
      });
    });

    test('should let Connect know if the popup was blocked', () => {
      spyOn(window, 'open').and.callFake(() => undefined);
      spyOn(Connect, 'postMessage').and.callFake(() => {});

      Connect.openPopupWindow(url);
      expect(window.open).toHaveBeenCalledWith(
        url,
        'targetWindow',
        `toolbar=no,location=no,status=no,menubar=no,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},top=84,left=212`
      );
      expect(mockWindow.focus).not.toHaveBeenCalled();
      expect(Connect.postMessage).toHaveBeenCalledWith({
        type: WINDOW_EVENT,
        closed: true,
        blocked: true,
      });
    });
  });

  describe('postMessage', () => {
    test('should call postMessage on (iframe)', () => {
      const iframeStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        contentWindow: { postMessage: jest.fn() },
        focus: jest.fn(),
      };
      const metaStub: any = {
        parentNode: { removeChild: jest.fn() },
        setAttribute: jest.fn(),
        focus: jest.fn(),
      };
      spyOn(document.head, 'appendChild').and.callFake(() => {});
      spyOn(document.body, 'appendChild').and.callFake(() => {});
      spyOn(window.document, 'createElement').and.callFake((element) =>
        element === 'iframe' ? iframeStub : metaStub
      );
      Connect.launch(url, {
        onDone: () => {},
        onError: () => {},
        onCancel: () => {},
      });
      iframeStub.onload();
      const data = { test: true };
      Connect.postMessage(data);
      expect(iframeStub.contentWindow.postMessage).toHaveBeenCalledWith(
        data,
        url
      );
    });

    test('should call postMessage on (popup)', () => {
      spyOn(window, 'open').and.returnValue(mockWindow);
      Connect.launch(
        url,
        { onDone: () => {}, onError: () => {}, onCancel: () => {} },
        { popup: true }
      );

      const data = { test: true };
      Connect.postMessage(data);
      expect(mockWindow.postMessage).toHaveBeenCalledWith(data, url);
    });
  });
});
