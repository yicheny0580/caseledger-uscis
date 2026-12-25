// ==UserScript==
// @name         CaseLedger — Unofficial USCIS Case Tracker
// @namespace    https://github.com/yicheny0580/caseledger-uscis
// @version      2.0.9
// @description  See updates, notices and case history in your signed-in USCIS account.
// @match        https://my.uscis.gov/account/*
// @match        https://my.uscis.gov/account
// @run-at       document-idle
// @noframes
// @homepageURL  https://github.com/yicheny0580/caseledger-uscis
// @supportURL   https://github.com/yicheny0580/caseledger-uscis/issues
// @downloadURL  https://github.com/yicheny0580/caseledger-uscis/releases/latest/download/caseledger.user.js
// @updateURL    https://github.com/yicheny0580/caseledger-uscis/releases/latest/download/caseledger.user.js
// @license      LicenseRef-MITNC-1.0
// @grant        none
// ==/UserScript==

/*
Built from unminified TypeScript source (https://github.com/yicheny0580/caseledger-uscis) via `npm run build`.
Bundled dependencies (all unminified):
  - dexie 4.4.7 (https://www.npmjs.com/package/dexie/v/4.4.7)
  - preact 11.3.0 (https://www.npmjs.com/package/preact/v/11.3.0)
  - zod 4.6.7 (https://www.npmjs.com/package/zod/v/4.6.7)
*/
"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/preact/src/constants.js
  var MODE_HYDRATE = 1 << 5;
  var MODE_SUSPENDED = 1 << 7;
  var INSERT_VNODE = 1 << 2;
  var MATCHED = 1 << 1;
  var REF_DETACHED = 1 << 3;
  var COMPONENT_PROCESSING_EXCEPTION = 1 << 0;
  var COMPONENT_PENDING_ERROR = 1 << 1;
  var COMPONENT_FORCE = 1 << 2;
  var COMPONENT_DIRTY = 1 << 3;
  var RESET_MODE = ~(MODE_HYDRATE | MODE_SUSPENDED);
  var SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  var XHTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
  var MATH_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
  var NULL = null;
  var UNDEFINED = void 0;
  var VNODE_MARKER = /* @__PURE__ */ Symbol.for("pv");
  var EMPTY_OBJ = (
    /** @type {any} */
    {}
  );
  var EMPTY_ARR = [];
  var MATHML_TOKEN_ELEMENTS = /^m(i|n|o|s|text|space)$/;
  var LIS_CANDIDATE = 1 << 4;

  // node_modules/preact/src/util.js
  var isArray = Array.isArray;
  var slice = EMPTY_ARR.slice;
  var assign = Object.assign;
  function removeNode(node2) {
    if (node2 && node2.parentNode) node2.remove();
  }

  // node_modules/preact/src/diff/catch-error.js
  function _catchError(error2, vnode, oldVNode, errorInfo) {
    let component, ctor, handled;
    for (; vnode = vnode._parent; ) {
      if ((component = vnode._component) && (vnode = component._vnode) && !(component._bits & COMPONENT_PROCESSING_EXCEPTION)) {
        component._bits |= COMPONENT_FORCE;
        try {
          ctor = component.constructor;
          if (handled = ctor && ctor.getDerivedStateFromError) {
            component.setState(ctor.getDerivedStateFromError(error2));
          }
          if (component.componentDidCatch) {
            component.componentDidCatch(error2, errorInfo || {});
            handled = 1;
          }
          if (handled && component._bits & COMPONENT_DIRTY) {
            component._bits |= COMPONENT_PENDING_ERROR;
            return;
          }
        } catch (e) {
          error2 = e;
        }
      }
    }
    resetRenderCount();
    throw error2;
  }

  // node_modules/preact/src/options.js
  var options = {
    _catchError
  };
  var options_default = options;

  // node_modules/preact/src/create-element.js
  var vnodeId = 0;
  function createVNode(type2, props2, key, ref, original) {
    const vnode = {
      type: type2,
      props: props2,
      key,
      ref,
      _children: NULL,
      _parent: NULL,
      _depth: 0,
      _dom: NULL,
      _component: NULL,
      constructor: VNODE_MARKER,
      _original: original || ++vnodeId,
      _index: -1,
      _flags: 0
    };
    if (!original && options_default.vnode) options_default.vnode(vnode);
    return vnode;
  }
  function Fragment(props2) {
    return props2.children;
  }

  // node_modules/preact/src/component.js
  function BaseComponent(props2, context) {
    this.props = props2;
    this.context = context;
    this._bits = 0;
  }
  BaseComponent.prototype.setState = function(update, callback) {
    let s = this._nextState;
    if (!s || s == this.state) {
      s = this._nextState = assign({}, this.state);
    }
    if (typeof update == "function") {
      update = update(assign({}, s), this.props);
    }
    if (update) {
      assign(s, update);
    } else {
      return;
    }
    if (this._vnode) {
      if (callback) {
        this._stateCallbacks.push(callback);
      }
      enqueueRender(this);
    }
  };
  BaseComponent.prototype.forceUpdate = function(callback) {
    if (this._vnode) {
      this._bits |= COMPONENT_FORCE;
      if (callback) this._renderCallbacks.push(callback);
      enqueueRender(this);
    }
  };
  BaseComponent.prototype.render = Fragment;
  function getDomSibling(vnode, childIndex) {
    if (childIndex != NULL) {
      let sibling;
      for (; childIndex < vnode._children.length; childIndex++) {
        sibling = vnode._children[childIndex];
        if (sibling && sibling._dom) {
          return sibling._dom;
        }
      }
      if (typeof vnode.type != "function" || vnode.props._parentDom) return NULL;
    }
    return vnode._parent && getDomSibling(vnode._parent, vnode._index + 1);
  }
  var rerenderQueue = [];
  var prevDebounce;
  var rerenderCount = 0;
  function resetRenderCount() {
    rerenderCount = 0;
  }
  function enqueueRender(c) {
    if (!(c._bits & COMPONENT_DIRTY) && (c._bits |= COMPONENT_DIRTY, rerenderQueue.push(c), !rerenderCount++) || prevDebounce != options_default.debounceRendering) {
      prevDebounce = options_default.debounceRendering;
      (prevDebounce || queueMicrotask)(process);
    }
  }
  var depthSort = (a, b) => a._vnode._depth - b._vnode._depth;
  function process() {
    try {
      let c, l = 1, oldVNode, newVNode, oldDom, parentDom, commitQueue, refQueue;
      while (rerenderQueue.length) {
        if (options_default._flushEffects) options_default._flushEffects();
        if (rerenderQueue.length > l) {
          rerenderQueue.sort(depthSort);
        }
        c = rerenderQueue.shift();
        l = rerenderQueue.length;
        if (c && c._bits & COMPONENT_DIRTY && (parentDom = c._parentDom)) {
          oldVNode = c._vnode;
          oldDom = oldVNode._dom;
          commitQueue = [];
          refQueue = [];
          newVNode = assign({ constructor: VNODE_MARKER }, oldVNode);
          newVNode._original = oldVNode._original + 1;
          if (options_default.vnode) options_default.vnode(newVNode);
          diff(
            parentDom,
            newVNode,
            oldVNode,
            c._globalContext,
            parentDom.namespaceURI,
            oldVNode._flags & MODE_HYDRATE ? [oldDom] : NULL,
            commitQueue,
            oldDom || getDomSibling(oldVNode),
            oldVNode._flags & MODE_HYDRATE,
            refQueue
          );
          newVNode._original = oldVNode._original;
          newVNode._parent._children[newVNode._index] = newVNode;
          commitRoot(commitQueue, newVNode, refQueue);
          oldVNode._parent = oldVNode._dom = NULL;
          if (newVNode._dom != oldDom) {
            while ((newVNode = newVNode._parent) && newVNode._component && !newVNode.props._parentDom) {
              newVNode._dom = NULL;
              newVNode._children.some(
                (child) => child && (newVNode._dom = child._dom)
              );
            }
          }
        }
      }
    } finally {
      if (rerenderCount = rerenderQueue.length) {
        (prevDebounce || queueMicrotask)(process);
      }
    }
  }

  // node_modules/preact/src/diff/children.js
  function diffChildren(parentDom, renderResult, newParentVNode, oldParentVNode, globalContext, namespace, excessDomChildren, commitQueue, oldDom, isHydrating, refQueue) {
    let i2, oldVNode, childVNode, newDom, firstChildDom;
    let oldChildren = oldParentVNode._children || EMPTY_ARR;
    if (!isArray(renderResult)) renderResult = [renderResult];
    let newChildrenLength = renderResult.length;
    oldDom = constructNewChildrenArray(
      newParentVNode,
      renderResult,
      oldChildren,
      oldDom,
      newChildrenLength
    );
    for (i2 = 0; i2 < newChildrenLength; i2++) {
      childVNode = newParentVNode._children[i2];
      if (childVNode == NULL) continue;
      oldVNode = ~childVNode._index && oldChildren[childVNode._index] || EMPTY_OBJ;
      childVNode._index = i2;
      let result = diff(
        parentDom,
        childVNode,
        oldVNode,
        globalContext,
        namespace,
        excessDomChildren,
        commitQueue,
        oldDom,
        isHydrating,
        refQueue
      );
      newDom = childVNode._dom;
      if (oldVNode.ref != childVNode.ref || oldVNode._flags & REF_DETACHED) {
        if (oldVNode.ref) applyRef(oldVNode.ref, NULL, childVNode, oldVNode);
        if (childVNode.ref) {
          refQueue.push(
            childVNode.ref,
            childVNode._component || newDom,
            childVNode
          );
        }
      }
      firstChildDom = firstChildDom || newDom;
      if (childVNode._flags & INSERT_VNODE && (!childVNode._original || !oldDom || oldDom != oldVNode._dom || typeof childVNode.type != "function")) {
        oldDom = insert(childVNode, oldDom, parentDom, !oldVNode._original);
      } else if (typeof childVNode.type == "function" && result !== UNDEFINED) {
        oldDom = result;
      } else if (newDom) {
        oldDom = newDom.nextSibling;
      }
      if (oldVNode._parent) oldVNode._parent = oldVNode._dom = NULL;
      childVNode._flags &= ~(INSERT_VNODE | LIS_CANDIDATE);
    }
    newParentVNode._dom = firstChildDom;
    return oldDom;
  }
  function constructNewChildrenArray(newParentVNode, renderResult, oldChildren, oldDom, newChildrenLength) {
    let i2;
    let childVNode;
    let oldVNode;
    let oldChildrenLength = oldChildren.length, remainingOldChildren = oldChildrenLength;
    let skew = 0;
    let moved = 0;
    let newChildren = newParentVNode._children = Array(newChildrenLength);
    for (i2 = 0; i2 < newChildrenLength; i2++) {
      childVNode = renderResult[i2];
      if (childVNode == NULL || typeof childVNode == "boolean" || typeof childVNode == "function") {
        newChildren[i2] = NULL;
        continue;
      } else if (typeof childVNode != "object" || childVNode.constructor === String) {
        childVNode = newChildren[i2] = createVNode(NULL, childVNode);
      } else if (isArray(childVNode)) {
        childVNode = newChildren[i2] = createVNode(Fragment, {
          children: childVNode
        });
      } else if (childVNode.constructor === VNODE_MARKER && childVNode._depth) {
        childVNode = newChildren[i2] = createVNode(
          childVNode.type,
          childVNode.props,
          childVNode.key,
          childVNode.ref,
          childVNode._original
        );
      } else {
        newChildren[i2] = childVNode;
      }
      const skewedIndex = i2 + skew;
      childVNode._parent = newParentVNode;
      childVNode._depth = newParentVNode._depth + 1;
      const matchingIndex = childVNode._index = findMatchingIndex(
        childVNode,
        oldChildren,
        skewedIndex,
        remainingOldChildren
      );
      oldVNode = NULL;
      if (~matchingIndex) {
        oldVNode = oldChildren[matchingIndex];
        remainingOldChildren--;
        if (oldVNode) {
          oldVNode._flags |= MATCHED;
        }
      }
      if (!oldVNode || !oldVNode._original) {
        if (!~matchingIndex) {
          if (newChildrenLength > oldChildrenLength) {
            skew--;
          } else if (newChildrenLength < oldChildrenLength) {
            skew++;
          }
        }
        if (typeof childVNode.type != "function") {
          childVNode._flags |= INSERT_VNODE;
        }
      } else {
        childVNode._flags |= LIS_CANDIDATE;
        if (matchingIndex == skewedIndex - 1) {
          skew--;
        } else if (matchingIndex == skewedIndex + 1) {
          skew++;
        } else if (matchingIndex != skewedIndex) {
          if (matchingIndex > skewedIndex) {
            skew--;
          } else {
            skew++;
          }
          moved = 1;
        }
      }
    }
    if (moved) {
      let tails = [];
      let lisLengths = [];
      for (i2 = 0; i2 < newChildrenLength; i2++) {
        childVNode = newChildren[i2];
        if (childVNode && childVNode._flags & LIS_CANDIDATE) {
          skew = 0;
          let hi = tails.length;
          while (skew < hi) {
            const mid = skew + hi >> 1;
            if (tails[mid] < childVNode._index) {
              skew = mid + 1;
            } else {
              hi = mid;
            }
          }
          tails[skew] = childVNode._index;
          lisLengths[i2] = skew + 1;
        }
      }
      skew = tails.length;
      while (i2--) {
        if (lisLengths[i2]) {
          if (lisLengths[i2] == skew) {
            skew--;
          } else {
            newChildren[i2]._flags |= INSERT_VNODE;
          }
        }
      }
    }
    if (remainingOldChildren) {
      for (i2 = 0; i2 < oldChildrenLength; i2++) {
        oldVNode = oldChildren[i2];
        if (oldVNode && !(oldVNode._flags & MATCHED)) {
          if (oldVNode._dom == oldDom) {
            oldDom = getDomSibling(oldVNode);
          }
          unmount(oldVNode, oldVNode);
        }
      }
    }
    return oldDom;
  }
  function insert(parentVNode, oldDom, parentDom, isMounting) {
    if (typeof parentVNode.type == "function") {
      if (parentVNode.props._parentDom) return oldDom;
      let children = parentVNode._children;
      if (children) {
        for (let i2 = 0; i2 < children.length; i2++) {
          const child = children[i2];
          if (child) {
            child._parent = parentVNode;
            oldDom = insert(child, oldDom, parentDom, false);
          }
        }
      }
      return oldDom;
    } else {
      if (oldDom && !oldDom.parentNode) {
        oldDom = getDomSibling(parentVNode);
        if (oldDom && !oldDom.parentNode) oldDom = NULL;
      }
      let dom = parentVNode._dom;
      let next = oldDom;
      while (next && next.nodeType == 8) next = next.nextSibling;
      if (dom != next) {
        if (!isMounting && parentDom.moveBefore && dom.parentNode) {
          parentDom.moveBefore(dom, oldDom);
        } else {
          parentDom.insertBefore(dom, oldDom || NULL);
        }
      }
      oldDom = dom;
    }
    while ((oldDom = oldDom && oldDom.nextSibling) && oldDom.nodeType == 8 && !oldDom.data.startsWith("$s")) ;
    return oldDom;
  }
  function findMatchingIndex(childVNode, oldChildren, skewedIndex, remainingOldChildren) {
    const key = childVNode.key;
    const type2 = childVNode.type;
    let oldVNode = oldChildren[skewedIndex];
    const matched = oldVNode && !(oldVNode._flags & MATCHED);
    let shouldSearch = (
      // (typeof type != 'function' || type === Fragment || key) &&
      // The ternary keeps this a Smi comparison; `> matched` would compare
      // number to boolean which V8 can't serve from the fast path.
      remainingOldChildren > (matched ? 1 : 0)
    );
    if (oldVNode === NULL && key == NULL || matched && key == oldVNode.key && type2 == oldVNode.type) {
      return skewedIndex;
    } else if (shouldSearch) {
      let x;
      for (x = skewedIndex - 1; x >= 0; x--) {
        oldVNode = oldChildren[x];
        if (oldVNode && !(oldVNode._flags & MATCHED) && key == oldVNode.key && type2 == oldVNode.type)
          return x;
      }
      for (x = skewedIndex + 1; x < oldChildren.length; x++) {
        oldVNode = oldChildren[x];
        if (oldVNode && !(oldVNode._flags & MATCHED) && key == oldVNode.key && type2 == oldVNode.type)
          return x;
      }
    }
    return -1;
  }

  // node_modules/preact/src/diff/props.js
  var EVENT_DISPATCHED = /* @__PURE__ */ Symbol();
  function setStyle(style, key, value) {
    if (value == NULL) value = "";
    if (key[0] == "-") {
      style.setProperty(key, value);
    } else {
      style[key] = value;
    }
  }
  var CAPTURE_REGEX = /(PointerCapture)$|Capture$/i;
  var eventClock = 0;
  function setProperty(dom, name, value, oldValue, namespace) {
    let useCapture;
    if (name == "style") {
      if (typeof value == "string") {
        dom.style.cssText = value;
      } else {
        if (typeof oldValue == "string") {
          dom.style.cssText = oldValue = "";
        }
        if (oldValue) {
          for (name in oldValue) {
            if (!(value && name in value)) {
              setStyle(dom.style, name);
            }
          }
        }
        if (value) {
          for (name in value) {
            if (!oldValue || value[name] !== oldValue[name]) {
              setStyle(dom.style, name, value[name]);
            }
          }
        }
      }
    } else if (name[0] == "o" && name[1] == "n") {
      if (typeof value != "function") value = NULL;
      (dom._listeners || (dom._listeners = {}))[name] = value;
      if (!value || typeof oldValue != "function") {
        const proxy = eventProxies[name] || (eventProxies[name] = createEventProxy(name));
        (dom._attached || (dom._attached = {}))[name] = eventClock;
        useCapture = name != (name = name.replace(CAPTURE_REGEX, "$1"));
        name = name.slice(2);
        if (name[0] < "a") name = name.toLowerCase();
        if (value) {
          dom.addEventListener(name, proxy, useCapture);
        } else {
          dom.removeEventListener(name, proxy, useCapture);
        }
      }
    } else {
      if (namespace == SVG_NAMESPACE) {
        name = name.replace(/xlink(H|:h)/, "h").replace(/sName$/, "s");
      } else if (name != "width" && name != "height" && name != "href" && name != "list" && name != "form" && // Default value in browsers is `-1` and an empty string is
      // cast to `0` instead
      name != "tabIndex" && name != "download" && name != "rowSpan" && name != "colSpan" && name != "role" && name != "popover" && name in dom) {
        try {
          dom[name] = value == NULL ? "" : value;
          return;
        } catch (e) {
        }
      }
      if (typeof value == "function") return;
      if (value != NULL && (value !== false || name[4] == "-")) {
        dom.setAttribute(name, name == "popover" && value == true ? "" : value);
      } else {
        dom.removeAttribute(name);
      }
    }
  }
  function createEventProxy(name) {
    return function(e) {
      let eventHandler = this._listeners;
      if (eventHandler) {
        eventHandler = eventHandler[name];
        if (e[EVENT_DISPATCHED] == NULL) {
          e[EVENT_DISPATCHED] = eventClock++;
        } else if (e[EVENT_DISPATCHED] < this._attached[name]) {
          return;
        }
        return eventHandler(options_default.event ? options_default.event(e) : e);
      }
    };
  }
  var eventProxies = {};

  // node_modules/preact/src/diff/index.js
  function diff(parentDom, newVNode, oldVNode, globalContext, namespace, excessDomChildren, commitQueue, oldDom, isHydrating, refQueue) {
    let tmp, resumed, newType = newVNode.type;
    if (newVNode.constructor !== VNODE_MARKER) return NULL;
    if (oldVNode._flags & MODE_SUSPENDED && // @ts-expect-error This is MODE_HYDRATE or 0
    (isHydrating = oldVNode._flags & MODE_HYDRATE, tmp = oldVNode._component._excess)) {
      newVNode._flags |= isHydrating;
      resumed = excessDomChildren = [];
      if (tmp.nodeType == 8) {
        oldDom = rangeEnd(tmp, excessDomChildren);
      } else {
        excessDomChildren.push(tmp);
      }
      oldDom = excessDomChildren[0] || oldDom;
    }
    if (tmp = options_default._diff) tmp(newVNode);
    outer: if (typeof newType == "function") {
      let oldCommitQueueLength = commitQueue.length;
      try {
        let c, oldProps, oldState, snapshot, newProps = newVNode.props;
        const isClassComponent = (tmp = newType.prototype) && tmp.render;
        tmp = newType.contextType;
        const provider = tmp && globalContext[tmp._id];
        const componentContext = tmp ? provider ? provider.props.value : tmp._defaultValue : globalContext;
        if (c = oldVNode._component) {
          newVNode._component = c;
          if (c._bits & COMPONENT_PENDING_ERROR) {
            c._bits |= COMPONENT_PROCESSING_EXCEPTION;
          }
        } else {
          if (isClassComponent) {
            newVNode._component = c = new newType(newProps, componentContext);
          } else {
            newVNode._component = c = new BaseComponent(
              newProps,
              componentContext
            );
            c.constructor = newType;
            c.render = doRender;
          }
          if (provider) provider.sub(c);
          if (!c.state) c.state = {};
          c._globalContext = globalContext;
          c._bits |= COMPONENT_DIRTY;
          c._renderCallbacks = [];
          c._stateCallbacks = [];
        }
        if (isClassComponent) {
          if (!c._nextState) c._nextState = c.state;
          if (newType.getDerivedStateFromProps) {
            if (c._nextState == c.state) {
              c._nextState = assign({}, c._nextState);
            }
            assign(
              c._nextState,
              newType.getDerivedStateFromProps(newProps, c._nextState)
            );
          }
        }
        oldProps = c.props;
        oldState = c.state;
        c._vnode = newVNode;
        if (!oldVNode._component) {
          if (isClassComponent && !newType.getDerivedStateFromProps && c.componentWillMount) {
            c.componentWillMount();
          }
          if (isClassComponent && c.componentDidMount) {
            c._renderCallbacks.push(c.componentDidMount);
          }
        } else {
          if (newProps !== oldProps && isClassComponent && !newType.getDerivedStateFromProps && c.componentWillReceiveProps) {
            c.componentWillReceiveProps(newProps, componentContext);
          }
          if (newVNode._original == oldVNode._original && !(c._bits & COMPONENT_DIRTY) || !(c._bits & COMPONENT_FORCE) && c.shouldComponentUpdate && c.shouldComponentUpdate(
            newProps,
            c._nextState,
            componentContext
          ) === false) {
            if (newVNode._original != oldVNode._original) {
              c.props = newProps;
              c.state = c._nextState;
              c._bits &= ~COMPONENT_DIRTY;
            }
            newVNode._dom = oldVNode._dom;
            newVNode._children = oldVNode._children;
            newVNode._children.some((vnode) => {
              if (vnode) vnode._parent = newVNode;
            });
            EMPTY_ARR.push.apply(c._renderCallbacks, c._stateCallbacks);
            c._stateCallbacks = [];
            if (c._renderCallbacks.length) {
              commitQueue.push(c);
            }
            oldDom = getDomSibling(oldVNode);
            break outer;
          }
          if (c.componentWillUpdate) {
            c.componentWillUpdate(newProps, c._nextState, componentContext);
          }
          if (isClassComponent && c.componentDidUpdate) {
            c._renderCallbacks.push(() => {
              c.componentDidUpdate(oldProps, oldState, snapshot);
            });
          }
        }
        c.context = componentContext;
        c.props = newProps;
        c._parentDom = parentDom;
        c._bits &= ~COMPONENT_FORCE;
        const renderHook = options_default._render;
        let remaining = isClassComponent ? 1 : 25;
        do {
          c._bits &= ~COMPONENT_DIRTY;
          if (renderHook) renderHook(newVNode);
          tmp = c.render(c.props, c.state = c._nextState, c.context);
        } while (c._bits & COMPONENT_DIRTY && --remaining);
        if (isClassComponent) {
          EMPTY_ARR.push.apply(c._renderCallbacks, c._stateCallbacks);
          c._stateCallbacks = [];
        }
        c.state = c._nextState;
        if (c.getChildContext) {
          globalContext = assign({}, globalContext, c.getChildContext());
        }
        if (isClassComponent && oldVNode._component && c.getSnapshotBeforeUpdate) {
          snapshot = c.getSnapshotBeforeUpdate(oldProps, oldState);
        }
        const renderResult = tmp && tmp.type === Fragment && tmp.key == NULL ? tmp.props.children : tmp;
        if (newProps._parentDom) {
          tmp = oldDom;
          parentDom = newProps._parentDom;
          namespace = parentDom.namespaceURI;
          isHydrating = excessDomChildren = NULL;
          if (oldVNode.props && oldVNode.props._parentDom != parentDom) {
            oldVNode._children.some((child) => {
              if (child) unmount(child, child);
            });
            oldVNode._children = NULL;
          }
          oldDom = oldVNode._children && getDomSibling(oldVNode, 0);
        }
        oldDom = diffChildren(
          parentDom,
          renderResult,
          newVNode,
          oldVNode,
          globalContext,
          namespace,
          excessDomChildren,
          commitQueue,
          oldDom,
          isHydrating,
          refQueue
        );
        if (newProps._parentDom) {
          newVNode._dom = NULL;
          oldDom = tmp;
        }
        newVNode._flags &= RESET_MODE;
        if (resumed) resumed.some(removeNode);
        if (c._renderCallbacks.length) {
          commitQueue.push(c);
        }
        if (c._bits & COMPONENT_PROCESSING_EXCEPTION) {
          c._bits &= ~(COMPONENT_PROCESSING_EXCEPTION | COMPONENT_PENDING_ERROR);
        }
      } catch (e) {
        commitQueue.length = oldCommitQueueLength;
        newVNode._original = NULL;
        if (isHydrating || excessDomChildren) {
          if (e && e.then) {
            let startMarker, end;
            newVNode._flags |= MODE_SUSPENDED | isHydrating;
            if (excessDomChildren) {
              let i2 = excessDomChildren.indexOf(oldDom || UNDEFINED), child;
              if (!~i2) i2 = excessDomChildren.length;
              while ((child = excessDomChildren[i2 - 1]) && child.nodeType == 8) {
                i2--;
              }
              for (; i2 < excessDomChildren.length; i2++) {
                if (child = excessDomChildren[i2]) {
                  excessDomChildren[i2] = NULL;
                  if (startMarker) {
                    if (child == end) break;
                  } else if (child.nodeType != 8) {
                    break;
                  } else if (child.data.startsWith("$s")) {
                    end = rangeEnd(startMarker = child);
                  }
                }
              }
            }
            if (!startMarker) {
              while (oldDom && oldDom.nodeType == 8 && oldDom.nextSibling) {
                oldDom = oldDom.nextSibling;
              }
              startMarker = oldDom;
            }
            startMarker = newVNode._component._excess || (newVNode._component._excess = startMarker);
            if (tmp = rangeEnd(startMarker)) {
              newVNode._dom = startMarker;
              oldDom = tmp;
            } else newVNode._dom = oldDom;
            oldDom = oldDom && oldDom.nextSibling;
          } else if (excessDomChildren) {
            excessDomChildren.some(removeNode);
          }
        } else {
          newVNode._dom = oldVNode._dom;
        }
        if (!newVNode._children) {
          newVNode._children = oldVNode._children || [];
        }
        newVNode._children.some((vnode) => {
          if (vnode) vnode._parent = newVNode;
        });
        if (!(e && e.then)) markAsForce(newVNode);
        if ((tmp = oldVNode._component) && tmp._vnode != newVNode) {
          (newVNode._component = tmp)._vnode = newVNode;
        }
        options_default._catchError(e, newVNode, oldVNode);
      }
    } else {
      oldDom = newVNode._dom = diffElementNodes(
        oldVNode._dom,
        newVNode,
        oldVNode,
        globalContext,
        namespace,
        excessDomChildren,
        commitQueue,
        isHydrating,
        refQueue,
        parentDom
      );
    }
    if (tmp = options_default.diffed) tmp(newVNode);
    return oldDom;
  }
  function rangeEnd(start2, nodes) {
    if (start2 && start2.nodeType == 8 && start2.data.startsWith("$s")) {
      for (let depth = 1; start2 = start2.nextSibling; ) {
        if (start2.nodeType == 8) {
          if (start2.data.startsWith("$s")) depth++;
          else if (start2.data.startsWith("/$s") && !--depth) return start2;
        }
        if (nodes) nodes.push(start2);
      }
    }
  }
  function markAsForce(vnode) {
    if (vnode) {
      if (vnode._component) vnode._component._bits |= COMPONENT_FORCE;
      if (vnode._children) vnode._children.some(markAsForce);
    }
  }
  function commitRoot(commitQueue, root, refQueue) {
    for (let i2 = 0; i2 < refQueue.length; ) {
      applyRef(refQueue[i2++], refQueue[i2++], refQueue[i2++]);
    }
    if (options_default._commit) options_default._commit(root, commitQueue);
    commitQueue.some((c) => {
      try {
        commitQueue = c._renderCallbacks;
        c._renderCallbacks = [];
        commitQueue.some((cb) => {
          cb.call(c);
        });
      } catch (e) {
        options_default._catchError(e, c._vnode);
      }
    });
  }
  function diffElementNodes(dom, newVNode, oldVNode, globalContext, namespace, excessDomChildren, commitQueue, isHydrating, refQueue, parentDom) {
    let oldProps = oldVNode.props || EMPTY_OBJ;
    const newProps = newVNode.props;
    const nodeType = (
      /** @type {string} */
      newVNode.type
    );
    let i2;
    let newHtml;
    let oldHtml;
    let newChildren;
    let value;
    let inputValue;
    let checked;
    if (nodeType == "svg") namespace = SVG_NAMESPACE;
    else if (nodeType == "math") namespace = MATH_NAMESPACE;
    else if (!namespace) namespace = XHTML_NAMESPACE;
    if (excessDomChildren) {
      for (i2 = 0; i2 < excessDomChildren.length; i2++) {
        value = excessDomChildren[i2];
        if (value && (nodeType ? value.localName == nodeType : value.nodeType == 3)) {
          dom = value;
          excessDomChildren[i2] = NULL;
          break;
        }
      }
    }
    if (!dom) {
      const doc = parentDom.ownerDocument || document;
      if (!nodeType) {
        return doc.createTextNode(newProps);
      }
      dom = doc.createElementNS(
        namespace,
        nodeType,
        newProps.is ? newProps : parentDom
      );
      if (isHydrating) {
        if (options_default._hydrationMismatch)
          options_default._hydrationMismatch(newVNode, excessDomChildren);
        isHydrating = false;
      }
      excessDomChildren = NULL;
    }
    if (!nodeType) {
      if (oldProps !== newProps && (!isHydrating || dom.data != newProps)) {
        dom.data = newProps;
      }
    } else {
      parentDom = nodeType == "template" && dom.content || dom;
      excessDomChildren = nodeType == "textarea" && newProps.defaultValue != NULL ? NULL : excessDomChildren && slice.call(parentDom.childNodes);
      if (!isHydrating && excessDomChildren) {
        oldProps = {};
        for (i2 = 0; i2 < dom.attributes.length; i2++) {
          value = dom.attributes[i2];
          oldProps[value.name] = value.value;
        }
      }
      for (i2 in oldProps) {
        value = oldProps[i2];
        if (i2 == "dangerouslySetInnerHTML") {
          oldHtml = value;
        } else if (i2 != "children" && !(i2 in newProps) && !(i2 == "value" && "defaultValue" in newProps) && !(i2 == "checked" && "defaultChecked" in newProps)) {
          setProperty(dom, i2, NULL, value, namespace);
        }
      }
      for (i2 in newProps) {
        value = newProps[i2];
        if (i2 == "children") {
          newChildren = value;
        } else if (i2 == "dangerouslySetInnerHTML") {
          newHtml = value;
        } else if (i2 == "value") {
          inputValue = value;
        } else if (i2 == "checked") {
          checked = value;
        } else if ((!isHydrating || typeof value == "function") && oldProps[i2] !== value) {
          setProperty(dom, i2, value, oldProps[i2], namespace);
        }
      }
      if (newHtml) {
        if (!isHydrating && (!oldHtml || newHtml.__html != oldHtml.__html && newHtml.__html != dom.innerHTML)) {
          dom.innerHTML = newHtml.__html;
        }
        newVNode._children = [];
      } else {
        if (oldHtml) dom.textContent = "";
        if (nodeType == "foreignObject" || namespace == MATH_NAMESPACE && MATHML_TOKEN_ELEMENTS.test(nodeType)) {
          namespace = XHTML_NAMESPACE;
        }
        diffChildren(
          parentDom,
          newChildren,
          newVNode,
          oldVNode,
          globalContext,
          namespace,
          excessDomChildren,
          commitQueue,
          excessDomChildren ? excessDomChildren[0] : oldVNode._children && getDomSibling(oldVNode, 0),
          isHydrating,
          refQueue
        );
        if (excessDomChildren) excessDomChildren.some(removeNode);
      }
      if (!isHydrating || nodeType == "textarea") {
        i2 = "value";
        if (nodeType == "progress" && inputValue == NULL) {
          dom.removeAttribute(i2);
        } else if (inputValue != UNDEFINED && // #2756 For the <progress>-element the initial value is 0,
        // despite the attribute not being present. When the attribute
        // is missing the progress bar is treated as indeterminate.
        // To fix that we'll always update it when it is 0 for progress elements
        (inputValue !== dom[i2] || nodeType == "progress" && !inputValue)) {
          setProperty(dom, i2, inputValue, oldProps[i2], namespace);
        }
        i2 = "checked";
        if (checked != UNDEFINED && checked != dom[i2]) {
          setProperty(dom, i2, checked, oldProps[i2], namespace);
        }
      }
    }
    return dom;
  }
  function applyRef(ref, value, vnode, owner) {
    try {
      if (typeof ref == "function") {
        if (value) value._refCleanup = ref(value) || 1;
        else if (owner && (owner = owner._component || owner._dom) && (value = owner._refCleanup)) {
          owner._refCleanup = NULL;
          if (typeof value == "function") value();
          else ref(NULL);
        }
      } else ref.current = value;
    } catch (e) {
      options_default._catchError(e, vnode);
    }
  }
  function unmount(vnode, parentVNode, skipRemove) {
    let r, end, nodes;
    if (options_default.unmount) options_default.unmount(vnode);
    if ((r = vnode.ref) && (!r.current || r.current == vnode._dom)) {
      applyRef(r, NULL, parentVNode, vnode);
    }
    if (r = vnode._component) {
      if (r.componentWillUnmount) {
        try {
          r.componentWillUnmount();
        } catch (e) {
          options_default._catchError(e, parentVNode);
        }
      }
      r._parentDom = r._globalContext = NULL;
    }
    if (r = vnode._children) {
      for (let i2 = 0; i2 < r.length; i2++) {
        if (r[i2]) {
          unmount(
            r[i2],
            parentVNode,
            // A portal's children live in another container, so a removed
            // host ancestor doesn't detach them; always remove them.
            typeof vnode.type == "function" ? skipRemove && !vnode.props._parentDom : true
          );
        }
      }
    }
    if (!skipRemove) {
      if ((r = vnode._component) && (r = r._excess) && (end = rangeEnd(r, nodes = []))) {
        if (r == vnode._dom) nodes.some(removeNode);
        removeNode(end);
        removeNode(r);
      }
      removeNode(vnode._dom);
    }
    vnode._dom = vnode._component = vnode._parent = NULL;
  }
  function doRender(props2, state, context) {
    return this.constructor(props2, context);
  }

  // node_modules/preact/src/render.js
  function render(vnode, parentDom) {
    if (options_default._root) options_default._root(vnode, parentDom);
    if (parentDom.nodeType == 9) {
      parentDom = parentDom.documentElement;
    }
    let isHydrating = vnode && vnode._flags & MODE_HYDRATE;
    let oldVNode = isHydrating ? NULL : parentDom._children;
    parentDom._children = createVNode(Fragment, { children: [vnode] });
    let commitQueue = [], refQueue = [];
    diff(
      parentDom,
      // Determine the new vnode tree and store it on the DOM element on
      // our custom `_children` property.
      parentDom._children,
      oldVNode || EMPTY_OBJ,
      EMPTY_OBJ,
      parentDom.namespaceURI,
      oldVNode ? NULL : parentDom.firstChild ? slice.call(parentDom.childNodes) : NULL,
      commitQueue,
      oldVNode ? oldVNode._dom : parentDom.firstChild,
      // @ts-expect-error we are doing a bit-wise operation so it's either 0 or true
      isHydrating,
      refQueue
    );
    commitRoot(commitQueue, parentDom._children, refQueue);
    parentDom._children.props.children = NULL;
  }

  // node_modules/preact/src/create-context.js
  var i = 0;
  function createContext(defaultValue) {
    function Context(props2) {
      if (!this.getChildContext) {
        let subs = /* @__PURE__ */ new Set();
        let ctx = {};
        ctx[Context._id] = this;
        this.getChildContext = () => ctx;
        this.shouldComponentUpdate = function(_props) {
          if (this.props.value != _props.value) {
            subs.forEach((c) => {
              c._bits |= COMPONENT_FORCE;
              enqueueRender(c);
            });
          }
        };
        this.sub = (c) => {
          subs.add(c);
          let old = c.componentWillUnmount;
          c.componentWillUnmount = () => {
            subs.delete(c);
            if (old) old.call(c);
          };
        };
      }
      return props2.children;
    }
    Context._id = "__cC" + i++;
    Context._defaultValue = defaultValue;
    Context.Consumer = (props2, contextValue) => {
      return props2.children(contextValue);
    };
    Context.Provider = Context.Consumer.contextType = Context;
    return Context;
  }

  // node_modules/zod/v4/core/util.js
  var util_exports = {};
  __export(util_exports, {
    BIGINT_FORMAT_RANGES: () => BIGINT_FORMAT_RANGES,
    CONSTANT_CATCH: () => CONSTANT_CATCH,
    Class: () => Class,
    NUMBER_FORMAT_RANGES: () => NUMBER_FORMAT_RANGES,
    aborted: () => aborted,
    allowsEval: () => allowsEval,
    assert: () => assert,
    assertEqual: () => assertEqual,
    assertIs: () => assertIs,
    assertNever: () => assertNever,
    assertNotEqual: () => assertNotEqual,
    assignProp: () => assignProp,
    attachSchema: () => attachSchema,
    base64ToUint8Array: () => base64ToUint8Array,
    base64urlToUint8Array: () => base64urlToUint8Array,
    cached: () => cached,
    captureStackTrace: () => captureStackTrace,
    cleanEnum: () => cleanEnum,
    cleanRegex: () => cleanRegex,
    clone: () => clone,
    cloneDef: () => cloneDef,
    codePointLength: () => codePointLength,
    constantCatch: () => constantCatch,
    createTransparentProxy: () => createTransparentProxy,
    defineLazy: () => defineLazy,
    defineLazyInternal: () => defineLazyInternal,
    derived: () => derived,
    esc: () => esc,
    escapeRegex: () => escapeRegex,
    explicitlyAborted: () => explicitlyAborted,
    extend: () => extend,
    finalizeIssue: () => finalizeIssue,
    floatSafeRemainder: () => floatSafeRemainder,
    getElementAtPath: () => getElementAtPath,
    getEnumValues: () => getEnumValues,
    getLengthableOrigin: () => getLengthableOrigin,
    getParsedType: () => getParsedType,
    getSizableOrigin: () => getSizableOrigin,
    hexToUint8Array: () => hexToUint8Array,
    hide: () => hide,
    installLazyProp: () => installLazyProp,
    isObject: () => isObject,
    isPlainObject: () => isPlainObject,
    issue: () => issue,
    joinValues: () => joinValues,
    jsonStringifyReplacer: () => jsonStringifyReplacer,
    members: () => members,
    merge: () => merge,
    mergeDefs: () => mergeDefs,
    normalizeParams: () => normalizeParams,
    nullish: () => nullish,
    numKeys: () => numKeys,
    objectClone: () => objectClone,
    omit: () => omit,
    optionalKeys: () => optionalKeys,
    own: () => own,
    parsedType: () => parsedType,
    partial: () => partial,
    pick: () => pick,
    prefixIssues: () => prefixIssues,
    primitiveTypes: () => primitiveTypes,
    promiseAllObject: () => promiseAllObject,
    propertyKeyTypes: () => propertyKeyTypes,
    randomString: () => randomString,
    rawShape: () => rawShape,
    required: () => required,
    safeExtend: () => safeExtend,
    shallowClone: () => shallowClone,
    sizeCaps: () => sizeCaps,
    slugify: () => slugify,
    stringifyPrimitive: () => stringifyPrimitive,
    toZod: () => toZod,
    uint8ArrayToBase64: () => uint8ArrayToBase64,
    uint8ArrayToBase64url: () => uint8ArrayToBase64url,
    uint8ArrayToHex: () => uint8ArrayToHex,
    unwrapMessage: () => unwrapMessage
  });
  function assertEqual(val) {
    return val;
  }
  function assertNotEqual(val) {
    return val;
  }
  function toZod() {
    return (schema) => schema;
  }
  function assertIs(_arg) {
  }
  function assertNever(_x) {
    throw new Error("Unexpected value in exhaustive check");
  }
  function assert(_) {
  }
  function getEnumValues(entries) {
    const numericValues = Object.values(entries).filter((v) => typeof v === "number");
    const values = Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
    return values;
  }
  function joinValues(array2, separator = "|") {
    return array2.map((val) => stringifyPrimitive(val)).join(separator);
  }
  function jsonStringifyReplacer(_, value) {
    if (typeof value === "bigint")
      return value.toString();
    return value;
  }
  var Cached = class {
    constructor(getter) {
      this._getter = getter;
      this._value = void 0;
    }
    get value() {
      const getter = this._getter;
      if (getter !== void 0) {
        this._value = getter();
        this._getter = void 0;
      }
      return this._value;
    }
  };
  function cached(getter) {
    return new Cached(getter);
  }
  function nullish(input) {
    return input === null || input === void 0;
  }
  function cleanRegex(source) {
    const start2 = source.startsWith("^") ? 1 : 0;
    const end = source.endsWith("$") ? source.length - 1 : source.length;
    return source.slice(start2, end);
  }
  function floatSafeRemainder(val, step) {
    const ratio = val / step;
    const roundedRatio = Math.round(ratio);
    const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(ratio), 1);
    if (Math.abs(ratio - roundedRatio) < tolerance)
      return 0;
    return ratio - roundedRatio;
  }
  var EVALUATING = /* @__PURE__ */ Symbol("evaluating");
  function defineLazy(object2, key, getter) {
    let value = void 0;
    Object.defineProperty(object2, key, {
      get() {
        if (value === EVALUATING) {
          return void 0;
        }
        if (value === void 0) {
          value = EVALUATING;
          value = getter();
        }
        return value;
      },
      set(v) {
        Object.defineProperty(object2, key, {
          value: v
          // configurable: true,
        });
      },
      configurable: true
    });
  }
  function objectClone(obj) {
    return Object.create(Object.getPrototypeOf(obj), Object.getOwnPropertyDescriptors(obj));
  }
  function assignProp(target, prop, value) {
    Object.defineProperty(target, prop, {
      value,
      writable: true,
      enumerable: true,
      configurable: true
    });
  }
  function rawShape(def) {
    const desc = Object.getOwnPropertyDescriptor(def, "shape");
    return desc?.get ? desc.get.raw : desc?.value;
  }
  function sourceShape(schema) {
    return rawShape(schema._zod.def) ?? schema._zod.def.shape;
  }
  function deferProp(target, key, getter) {
    Object.defineProperty(target, key, {
      get() {
        const value = getter();
        assignProp(this, key, value);
        return value;
      },
      enumerable: true,
      configurable: true
    });
  }
  function putProp(target, key, value) {
    if (key in target)
      assignProp(target, key, value);
    else
      target[key] = value;
  }
  function mirrorShape(target, source, keys2, wrap2) {
    const raw = sourceShape(source);
    for (const key of keys2) {
      const desc = Object.getOwnPropertyDescriptor(raw, key);
      if (!desc.enumerable)
        continue;
      if (desc.get) {
        deferProp(target, key, () => {
          const value = source._zod.def.shape[key];
          return wrap2 ? wrap2(value, key) : value;
        });
      } else
        putProp(target, key, wrap2 ? wrap2(desc.value, key) : desc.value);
    }
  }
  function mirrorProps(target, source) {
    for (const key of Reflect.ownKeys(source)) {
      const desc = Object.getOwnPropertyDescriptor(source, key);
      if (!desc.enumerable)
        continue;
      if (desc.get)
        deferProp(target, key, () => source[key]);
      else
        putProp(target, key, desc.value);
    }
  }
  function mergeDefs(...defs) {
    const mergedDescriptors = {};
    for (const def of defs) {
      const descriptors = Object.getOwnPropertyDescriptors(def);
      Object.assign(mergedDescriptors, descriptors);
    }
    return Object.defineProperties({}, mergedDescriptors);
  }
  function cloneDef(schema) {
    return mergeDefs(schema._zod.def);
  }
  function getElementAtPath(obj, path) {
    if (!path)
      return obj;
    return path.reduce((acc, key) => acc?.[key], obj);
  }
  function promiseAllObject(promisesObj) {
    const keys2 = Object.keys(promisesObj);
    const promises = keys2.map((key) => promisesObj[key]);
    return Promise.all(promises).then((results) => {
      const resolvedObj = {};
      for (let i2 = 0; i2 < keys2.length; i2++) {
        resolvedObj[keys2[i2]] = results[i2];
      }
      return resolvedObj;
    });
  }
  function randomString(length = 10) {
    const chars = "abcdefghijklmnopqrstuvwxyz";
    let str = "";
    for (let i2 = 0; i2 < length; i2++) {
      str += chars[Math.floor(Math.random() * chars.length)];
    }
    return str;
  }
  function esc(str) {
    return JSON.stringify(str);
  }
  function slugify(input) {
    return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
  }
  var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {
  };
  function isObject(data) {
    return typeof data === "object" && data !== null && !Array.isArray(data);
  }
  var allowsEval = /* @__PURE__ */ cached(() => {
    if (globalConfig.jitless) {
      return false;
    }
    if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) {
      return false;
    }
    try {
      const F = Function;
      new F("");
      return true;
    } catch (_) {
      return false;
    }
  });
  function isPlainObject(o) {
    if (isObject(o) === false)
      return false;
    const ctor = o.constructor;
    if (ctor === void 0)
      return true;
    if (typeof ctor !== "function")
      return true;
    const prot = ctor.prototype;
    if (isObject(prot) === false)
      return false;
    if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) {
      return false;
    }
    return true;
  }
  function shallowClone(o) {
    if (isPlainObject(o))
      return { ...o };
    if (Array.isArray(o))
      return [...o];
    if (o instanceof Map)
      return new Map(o);
    if (o instanceof Set)
      return new Set(o);
    return o;
  }
  function numKeys(data) {
    let keyCount = 0;
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        keyCount++;
      }
    }
    return keyCount;
  }
  var getParsedType = (data) => {
    const t = typeof data;
    switch (t) {
      case "undefined":
        return "undefined";
      case "string":
        return "string";
      case "number":
        return Number.isNaN(data) ? "nan" : "number";
      case "boolean":
        return "boolean";
      case "function":
        return "function";
      case "bigint":
        return "bigint";
      case "symbol":
        return "symbol";
      case "object":
        if (Array.isArray(data)) {
          return "array";
        }
        if (data === null) {
          return "null";
        }
        if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
          return "promise";
        }
        if (typeof Map !== "undefined" && data instanceof Map) {
          return "map";
        }
        if (typeof Set !== "undefined" && data instanceof Set) {
          return "set";
        }
        if (typeof Date !== "undefined" && data instanceof Date) {
          return "date";
        }
        if (typeof File !== "undefined" && data instanceof File) {
          return "file";
        }
        return "object";
      default:
        throw new Error(`Unknown data type: ${t}`);
    }
  };
  var propertyKeyTypes = /* @__PURE__ */ new Set(["string", "number", "symbol"]);
  var primitiveTypes = /* @__PURE__ */ new Set([
    "string",
    "number",
    "bigint",
    "boolean",
    "symbol",
    "undefined"
  ]);
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function clone(inst, def, params) {
    const cl = new inst._zod.constr(def ?? inst._zod.def);
    if (!def || params?.parent)
      cl._zod.parent = inst;
    return cl;
  }
  function normalizeParams(_params) {
    const params = _params;
    if (!params)
      return {};
    if (typeof params === "string")
      return { error: () => params };
    if (params?.message !== void 0) {
      if (params?.error !== void 0)
        throw new Error("Cannot specify both `message` and `error` params");
      params.error = params.message;
    }
    delete params.message;
    if (typeof params.error === "string")
      return { ...params, error: () => params.error };
    return params;
  }
  function createTransparentProxy(getter) {
    let target;
    return new Proxy({}, {
      get(_, prop, receiver) {
        target ?? (target = getter());
        return Reflect.get(target, prop, receiver);
      },
      set(_, prop, value, receiver) {
        target ?? (target = getter());
        return Reflect.set(target, prop, value, receiver);
      },
      has(_, prop) {
        target ?? (target = getter());
        return Reflect.has(target, prop);
      },
      deleteProperty(_, prop) {
        target ?? (target = getter());
        return Reflect.deleteProperty(target, prop);
      },
      ownKeys(_) {
        target ?? (target = getter());
        return Reflect.ownKeys(target);
      },
      getOwnPropertyDescriptor(_, prop) {
        target ?? (target = getter());
        return Reflect.getOwnPropertyDescriptor(target, prop);
      },
      defineProperty(_, prop, descriptor) {
        target ?? (target = getter());
        return Reflect.defineProperty(target, prop, descriptor);
      }
    });
  }
  function stringifyPrimitive(value) {
    if (typeof value === "bigint")
      return value.toString() + "n";
    if (typeof value === "string")
      return `"${value}"`;
    return `${value}`;
  }
  function optionalKeys(shape) {
    return Object.keys(shape).filter((k) => {
      return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
    });
  }
  var NUMBER_FORMAT_RANGES = /* @__PURE__ */ (() => ({
    safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
    int32: [-2147483648, 2147483647],
    uint32: [0, 4294967295],
    float32: [-34028234663852886e22, 34028234663852886e22],
    float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
  }))();
  var BIGINT_FORMAT_RANGES = {
    int64: [/* @__PURE__ */ BigInt("-9223372036854775808"), /* @__PURE__ */ BigInt("9223372036854775807")],
    uint64: [/* @__PURE__ */ BigInt(0), /* @__PURE__ */ BigInt("18446744073709551615")]
  };
  function pick(schema, mask) {
    const currDef = schema._zod.def;
    const checks = currDef.checks;
    const hasChecks = checks && checks.length > 0;
    if (hasChecks) {
      throw new Error(".pick() cannot be used on object schemas containing refinements");
    }
    const newShape = {};
    mirrorShape(newShape, schema, maskedKeys(schema, mask));
    return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
  }
  function maskedKeys(schema, mask) {
    const raw = sourceShape(schema);
    const keys2 = [];
    for (const key of Reflect.ownKeys(mask)) {
      if (!Object.getOwnPropertyDescriptor(raw, key)?.enumerable) {
        throw new Error(`Unrecognized key: "${String(key)}"`);
      }
      if (mask[key])
        keys2.push(key);
    }
    return keys2;
  }
  function omit(schema, mask) {
    const currDef = schema._zod.def;
    const checks = currDef.checks;
    const hasChecks = checks && checks.length > 0;
    if (hasChecks) {
      throw new Error(".omit() cannot be used on object schemas containing refinements");
    }
    const omitted2 = new Set(maskedKeys(schema, mask));
    const newShape = {};
    mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)).filter((key) => !omitted2.has(key)));
    return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
  }
  function extend(schema, shape) {
    if (!isPlainObject(shape)) {
      throw new Error("Invalid input to extend: expected a plain object");
    }
    const checks = schema._zod.def.checks;
    const hasChecks = checks && checks.length > 0;
    if (hasChecks) {
      const existingShape = sourceShape(schema);
      for (const key of Reflect.ownKeys(shape)) {
        if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) {
          throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
        }
      }
    }
    return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
  }
  function extended(schema, shape) {
    const newShape = {};
    mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
    mirrorProps(newShape, shape);
    return newShape;
  }
  function safeExtend(schema, shape) {
    if (!isPlainObject(shape)) {
      throw new Error("Invalid input to safeExtend: expected a plain object");
    }
    return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
  }
  function merge(a, b) {
    if (!b?._zod?.def) {
      throw new Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
    }
    if (a._zod.def.checks?.length) {
      throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
    }
    const newShape = {};
    mirrorShape(newShape, a, Reflect.ownKeys(sourceShape(a)));
    mirrorShape(newShape, b, Reflect.ownKeys(sourceShape(b)));
    const def = mergeDefs(a._zod.def, {
      shape: newShape,
      get catchall() {
        return b._zod.def.catchall;
      },
      checks: b._zod.def.checks ?? []
    });
    return clone(a, def);
  }
  function partial(Class2, schema, mask, name = "partial") {
    const currDef = schema._zod.def;
    const checks = currDef.checks;
    const hasChecks = checks && checks.length > 0;
    if (hasChecks) {
      throw new Error(`.${name}() cannot be used on object schemas containing refinements`);
    }
    const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
    const newShape = {};
    mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), Class2 && ((value, key) => selected && !selected.has(key) ? value : new Class2({ type: "optional", innerType: value })));
    return clone(schema, mergeDefs(schema._zod.def, { shape: newShape, checks: [] }));
  }
  function required(Class2, schema, mask) {
    const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
    const newShape = {};
    mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), (value, key) => (
      // overwrite with non-optional
      selected && !selected.has(key) ? value : new Class2({ type: "nonoptional", innerType: value })
    ));
    return clone(schema, mergeDefs(schema._zod.def, { shape: newShape }));
  }
  function aborted(x, startIndex = 0) {
    if (x.aborted === true)
      return true;
    for (let i2 = startIndex; i2 < x.issues.length; i2++) {
      if (x.issues[i2]?.continue !== true) {
        return true;
      }
    }
    return false;
  }
  function explicitlyAborted(x, startIndex = 0) {
    if (x.aborted === true)
      return true;
    for (let i2 = startIndex; i2 < x.issues.length; i2++) {
      if (x.issues[i2]?.continue === false) {
        return true;
      }
    }
    return false;
  }
  function prefixIssues(path, issues) {
    return issues.map((iss) => {
      var _a4;
      (_a4 = iss).path ?? (_a4.path = []);
      iss.path.unshift(path);
      return iss;
    });
  }
  function unwrapMessage(message) {
    return typeof message === "string" ? message : message?.message;
  }
  function sizeCaps(defChecks) {
    const caps = [];
    for (const ch of defChecks ?? []) {
      const d = ch._zod.def;
      if (!/_(length|size)$|_equals$/.test(d.check))
        break;
      const max = d.maximum ?? d.length ?? d.size;
      if (max >= 0)
        caps.push([max, ch]);
    }
    return caps;
  }
  function attachSchema(issues, start2, inst) {
    var _a4;
    for (let i2 = start2; i2 < issues.length; i2++) {
      (_a4 = issues[i2]).schema ?? (_a4.schema = inst);
    }
  }
  function finalizeIssue(iss, ctx, config2) {
    var _a4;
    const traits = iss.inst?._zod?.traits;
    if (traits?.has("$ZodType")) {
      if (traits.has("$ZodCheck"))
        (_a4 = iss).schema ?? (_a4.schema = iss.inst);
      else
        iss.schema = iss.inst;
    }
    const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
    const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config2.customError?.(iss)) ?? unwrapMessage(config2.localeError?.(iss)) ?? "Invalid input";
    const full = {};
    for (const k of Object.keys(iss)) {
      if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__")
        continue;
      full[k] = iss[k];
    }
    full.path ?? (full.path = []);
    full.message = message;
    if (ctx?.reportInput) {
      full.input = iss.input;
    }
    return full;
  }
  function getSizableOrigin(input) {
    if (input instanceof Set)
      return "set";
    if (input instanceof Map)
      return "map";
    if (input instanceof File)
      return "file";
    return "unknown";
  }
  var highSurrogate = /[\uD800-\uDBFF]/;
  function codePointLength(str) {
    const units = str.length;
    if (!highSurrogate.test(str))
      return units;
    let count = units;
    for (let i2 = 0; i2 < units - 1; i2++) {
      if ((str.charCodeAt(i2) & 64512) === 55296 && (str.charCodeAt(i2 + 1) & 64512) === 56320) {
        count--;
        i2++;
      }
    }
    return count;
  }
  function getLengthableOrigin(input) {
    if (Array.isArray(input))
      return "array";
    if (typeof input === "string")
      return "string";
    return "unknown";
  }
  function parsedType(data) {
    const t = typeof data;
    switch (t) {
      case "number": {
        return Number.isNaN(data) ? "nan" : "number";
      }
      case "object": {
        if (data === null) {
          return "null";
        }
        if (Array.isArray(data)) {
          return "array";
        }
        const obj = data;
        if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) {
          return obj.constructor.name;
        }
      }
    }
    return t;
  }
  function issue(...args) {
    const [iss, input, inst] = args;
    if (typeof iss === "string") {
      return {
        message: iss,
        code: "custom",
        input,
        inst
      };
    }
    return { ...iss };
  }
  function cleanEnum(obj) {
    return Object.entries(obj).filter(([k, _]) => {
      return Number.isNaN(Number.parseInt(k, 10));
    }).map((el) => el[1]);
  }
  function base64ToUint8Array(base642) {
    const binaryString = atob(base642);
    const bytes = new Uint8Array(binaryString.length);
    for (let i2 = 0; i2 < binaryString.length; i2++) {
      bytes[i2] = binaryString.charCodeAt(i2);
    }
    return bytes;
  }
  function uint8ArrayToBase64(bytes) {
    let binaryString = "";
    for (let i2 = 0; i2 < bytes.length; i2++) {
      binaryString += String.fromCharCode(bytes[i2]);
    }
    return btoa(binaryString);
  }
  function base64urlToUint8Array(base64url2) {
    const base642 = base64url2.replace(/-/g, "+").replace(/_/g, "/");
    const padding = "=".repeat((4 - base642.length % 4) % 4);
    return base64ToUint8Array(base642 + padding);
  }
  function uint8ArrayToBase64url(bytes) {
    return uint8ArrayToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  }
  function hexToUint8Array(hex) {
    const cleanHex = hex.replace(/^0x/, "");
    if (cleanHex.length % 2 !== 0) {
      throw new Error("Invalid hex string length");
    }
    const bytes = new Uint8Array(cleanHex.length / 2);
    for (let i2 = 0; i2 < cleanHex.length; i2 += 2) {
      bytes[i2 / 2] = Number.parseInt(cleanHex.slice(i2, i2 + 2), 16);
    }
    return bytes;
  }
  function uint8ArrayToHex(bytes) {
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  var Class = class {
    constructor(..._args) {
    }
  };
  function members(proto, table) {
    for (const key in table) {
      const desc = Object.getOwnPropertyDescriptor(table, key);
      if (desc.get)
        Object.defineProperty(proto, key, { ...desc, enumerable: false });
      else
        defineBound(proto, key, desc.value);
    }
  }
  function own(inst, key, value, enumerable = true) {
    Object.defineProperty(inst, key, { configurable: true, writable: true, enumerable, value });
    return value;
  }
  function hide(inst, key, value) {
    return own(inst, key, value, false);
  }
  // @__NO_SIDE_EFFECTS__
  function derived(computes, table) {
    for (const key in computes) {
      const compute = computes[key];
      Object.defineProperty(table, key, {
        configurable: true,
        enumerable: true,
        get() {
          return own(this, key, compute(this));
        },
        set(value) {
          own(this, key, value);
        }
      });
    }
    return table;
  }
  function defineBound(proto, key, fn) {
    Object.defineProperty(proto, key, {
      configurable: true,
      get() {
        return this == null ? fn : own(this, key, fn.bind(this));
      },
      set(value) {
        own(this, key, value);
      }
    });
  }
  function claim(inst, sentinel) {
    const proto = Object.getPrototypeOf(inst);
    return sentinel in proto ? void 0 : proto;
  }
  var installing;
  var broke = false;
  var breaker = {
    configurable: true,
    get() {
      broke = true;
      return void 0;
    }
  };
  function defineLazyInternal(inst, key, compute) {
    const proto = Object.getPrototypeOf(inst._zod);
    if (key in proto && installing !== inst._zod) {
      installing = void 0;
      return;
    }
    installing = inst._zod;
    Object.defineProperty(proto, key, {
      configurable: true,
      get() {
        Object.defineProperty(this, key, breaker);
        const outer = broke;
        broke = false;
        try {
          const value = compute(this);
          if (broke)
            delete this[key];
          else
            Object.defineProperty(this, key, { configurable: true, writable: true, value });
          broke = broke || outer;
          return value;
        } catch (err) {
          delete this[key];
          broke = broke || outer;
          throw err;
        }
      },
      set(value) {
        Object.defineProperty(this, key, { configurable: true, writable: true, value });
      }
    });
  }
  function installLazyProp(inst, key, make, enumerable) {
    const proto = claim(inst, key);
    if (!proto)
      return;
    Object.defineProperty(proto, key, {
      configurable: true,
      get() {
        const desc = { configurable: true, writable: true, enumerable, value: void 0 };
        Object.defineProperty(this, key, desc);
        desc.value = make(this);
        Object.defineProperty(this, key, desc);
        return desc.value;
      },
      set(value) {
        Object.defineProperty(this, key, { configurable: true, writable: true, enumerable, value });
      }
    });
  }
  var CONSTANT_CATCH = "~constantCatch";
  function constantCatch(value) {
    const fn = () => value;
    fn[CONSTANT_CATCH] = true;
    return fn;
  }

  // node_modules/zod/v4/core/core.js
  var _a;
  var _zodDesc = { value: void 0, enumerable: false };
  var _E = "captureStackTrace" in Error ? Error : null;
  function newError(Definition) {
    const E = _E;
    if (E) {
      const saved = E.stackTraceLimit;
      if (typeof saved === "number") {
        try {
          E.stackTraceLimit = 0;
        } catch {
          _E = null;
          return new Definition();
        }
        try {
          return new Definition();
        } finally {
          E.stackTraceLimit = saved;
        }
      }
    }
    return new Definition();
  }
  // @__NO_SIDE_EFFECTS__
  function $constructor(name, initializer3, proto, params) {
    const zodProto = {};
    function Internals(def) {
      this.def = def;
      this.constr = _;
      this.traits = /* @__PURE__ */ new Set();
    }
    Internals.prototype = zodProto;
    const protoMembers = proto;
    const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
    function init(inst, def) {
      if (!inst._zod) {
        _zodDesc.value = new Internals(def);
        try {
          Object.defineProperty(inst, "_zod", _zodDesc);
        } finally {
          _zodDesc.value = void 0;
        }
      } else if (inst._zod.traits.has(name)) {
        return;
      }
      inst._zod.traits.add(name);
      initializer3(inst, def);
      if (initialized) {
        const own2 = Object.getPrototypeOf(inst);
        const ctorProto = inst._zod.constr.prototype;
        let up = own2;
        while (up && up !== ctorProto)
          up = Object.getPrototypeOf(up);
        const target = up ?? own2;
        if (!initialized.has(target)) {
          initialized.add(target);
          members(target, protoMembers);
        }
      }
      const proto2 = _.prototype;
      for (const k in proto2) {
        if (!Object.prototype.hasOwnProperty.call(proto2, k))
          continue;
        if (!(k in inst)) {
          inst[k] = proto2[k].bind(inst);
        }
      }
    }
    const Parent = params?.Parent ?? Object;
    class Definition extends Parent {
    }
    Object.defineProperty(Definition, "name", { value: name });
    function _(def) {
      const inst = params?.Parent ? newError(Definition) : this;
      init(inst, def);
      const deferred = inst._zod.deferred;
      if (deferred) {
        for (const fn of deferred) {
          fn();
        }
        inst._zod.deferred = void 0;
      }
      const pp = globalThis.__zod_globalConfig?.postProcessor;
      if (pp)
        pp(inst);
      return inst;
    }
    Object.defineProperty(_, "init", { value: init });
    Object.defineProperty(_, Symbol.hasInstance, {
      value: (inst) => {
        if (params?.Parent && inst instanceof params.Parent)
          return true;
        return inst?._zod?.traits?.has(name);
      }
    });
    Object.defineProperty(_, "name", { value: name });
    return _;
  }
  var $ZodAsyncError = class extends Error {
    constructor() {
      super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
    }
  };
  var $ZodEncodeError = class extends Error {
    constructor(name) {
      super(`Encountered unidirectional transform during encode: ${name}`);
      this.name = "ZodEncodeError";
    }
  };
  (_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
  var globalConfig = globalThis.__zod_globalConfig;
  function config(newConfig) {
    if (newConfig)
      Object.assign(globalConfig, newConfig);
    return globalConfig;
  }

  // node_modules/zod/v4/core/errors.js
  function _getMessage() {
    const internals = this._zod;
    internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
    return internals.message;
  }
  function _setMessage(value) {
    this._zod.message = value;
  }
  var _messageDesc = {
    get: _getMessage,
    set: _setMessage,
    enumerable: true,
    configurable: true
  };
  var _issuesDesc = { value: void 0, enumerable: false };
  var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
  var initializer = (inst, def) => {
    inst.name = "$ZodError";
    _issuesDesc.value = def;
    Object.defineProperty(inst, "issues", _issuesDesc);
    _issuesDesc.value = void 0;
    Object.defineProperty(inst, "message", _messageDesc);
    const proto = Object.getPrototypeOf(inst);
    if (!_installedToString.has(proto)) {
      _installedToString.add(proto);
      Object.defineProperty(proto, "toString", {
        configurable: true,
        enumerable: false,
        get() {
          const value = () => this.message;
          Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
          return value;
        },
        set(value) {
          Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
        }
      });
    }
  };
  var $ZodError = $constructor("$ZodError", initializer);
  var $ZodRealError = $constructor("$ZodError", initializer, void 0, {
    Parent: Error
  });
  function node(obj, key, make) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) {
      if (key === "__proto__") {
        Object.defineProperty(obj, key, { value: make(), writable: true, enumerable: true, configurable: true });
      } else {
        obj[key] = make();
      }
    }
    return obj[key];
  }
  function flattenError(error2, mapper = (issue2) => issue2.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of error2.issues) {
      if (sub.path.length > 0) {
        node(fieldErrors, sub.path[0], () => []).push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  function formatError(error2, mapper = (issue2) => issue2.message) {
    const fieldErrors = { _errors: [] };
    const processError = (error3, path = []) => {
      for (const issue2 of error3.issues) {
        if (issue2.code === "invalid_union" && issue2.errors.length) {
          issue2.errors.map((issues) => processError({ issues }, [...path, ...issue2.path]));
        } else if (issue2.code === "invalid_key") {
          processError({ issues: issue2.issues }, [...path, ...issue2.path]);
        } else if (issue2.code === "invalid_element") {
          processError({ issues: issue2.issues }, [...path, ...issue2.path]);
        } else {
          const fullpath = [...path, ...issue2.path];
          if (fullpath.length === 0) {
            fieldErrors._errors.push(mapper(issue2));
          } else {
            let curr = fieldErrors;
            let i2 = 0;
            while (i2 < fullpath.length) {
              const el = fullpath[i2];
              const terminal = i2 === fullpath.length - 1;
              if (el === "_errors") {
                if (terminal)
                  curr._errors.push(mapper(issue2));
                i2++;
                continue;
              }
              if (!Object.prototype.hasOwnProperty.call(curr, el)) {
                Object.defineProperty(curr, el, {
                  value: { _errors: [] },
                  enumerable: true,
                  writable: true,
                  configurable: true
                });
              }
              const node2 = curr[el];
              if (terminal) {
                node2._errors.push(mapper(issue2));
              }
              curr = node2;
              i2++;
            }
          }
        }
      }
    };
    processError(error2);
    return fieldErrors;
  }

  // node_modules/zod/v4/core/parse.js
  function finalizeParams(callee, params) {
    return { callee: params?.callee ?? callee, Err: params?.Err };
  }
  var _parse = (_Err) => {
    const fn = (schema, value, _ctx, _params) => {
      const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
      const result = schema._zod.run({ value, issues: [] }, ctx);
      if (result instanceof Promise) {
        throw new $ZodAsyncError();
      }
      if (result.issues.length) {
        const e = new (_params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
        captureStackTrace(e, _params?.callee ?? fn);
        throw e;
      }
      return result.value;
    };
    return fn;
  };
  var _parseAsync = (_Err) => {
    const fn = async (schema, value, _ctx, params) => {
      const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
      let result = schema._zod.run({ value, issues: [] }, ctx);
      if (result instanceof Promise)
        result = await result;
      if (result.issues.length) {
        const e = new (params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
        captureStackTrace(e, params?.callee ?? fn);
        throw e;
      }
      return result.value;
    };
    return fn;
  };
  var _safeParse = (_Err) => (schema, value, _ctx) => {
    const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
    const result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise) {
      throw new $ZodAsyncError();
    }
    return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
  };
  function failure(Err, issues, ctx) {
    let error2;
    return {
      success: false,
      get error() {
        if (!error2) {
          error2 = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
          issues = void 0;
          ctx = void 0;
        }
        return error2;
      },
      set error(e) {
        error2 = e;
        issues = void 0;
        ctx = void 0;
      }
    };
  }
  var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
    const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
    let result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise)
      result = await result;
    return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
  };
  var COMPILE_INVALID = /* @__PURE__ */ Symbol.for("zod.compile.invalid");
  var COMPILE_FALLBACK = /* @__PURE__ */ Symbol.for("zod.compile.fallback");
  var validate = ((schema, value, _ctx) => {
    const validator = schema._zod.bag.validator;
    if (validator !== void 0) {
      if (validator(value) !== COMPILE_INVALID)
        return true;
      if (validator.definite === true && _ctx === void 0)
        return false;
    }
    return validateFallback(schema, value, _ctx);
  });
  function validateFallback(schema, value, _ctx) {
    const ctx = _ctx ? { ..._ctx, async: false, abortEarly: true } : { async: false, abortEarly: true };
    const fallbackRun = schema._zod.bag.fallbackRun;
    let result;
    if (fallbackRun) {
      ctx[COMPILE_FALLBACK] = true;
      result = fallbackRun({ value, issues: [] }, ctx);
    } else {
      result = schema._zod.run({ value, issues: [] }, ctx);
    }
    if (result instanceof Promise) {
      throw new $ZodAsyncError();
    }
    return result.issues.length === 0;
  }
  var validateAsync = async (schema, value, _ctx) => {
    const ctx = _ctx ? { ..._ctx, async: true, abortEarly: true } : { async: true, abortEarly: true };
    let result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise)
      result = await result;
    return result.issues.length === 0;
  };
  var _encode = (_Err) => {
    const parse2 = _parse(_Err);
    const fn = (schema, value, _ctx, _params) => {
      const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
      return parse2(schema, value, ctx, finalizeParams(fn, _params));
    };
    return fn;
  };
  var _decode = (_Err) => {
    const parse2 = _parse(_Err);
    const fn = (schema, value, _ctx, _params) => {
      return parse2(schema, value, _ctx, finalizeParams(fn, _params));
    };
    return fn;
  };
  var _encodeAsync = (_Err) => {
    const parseAsync2 = _parseAsync(_Err);
    const fn = async (schema, value, _ctx, _params) => {
      const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
      return await parseAsync2(schema, value, ctx, finalizeParams(fn, _params));
    };
    return fn;
  };
  var _decodeAsync = (_Err) => {
    const parseAsync2 = _parseAsync(_Err);
    const fn = async (schema, value, _ctx, _params) => {
      return await parseAsync2(schema, value, _ctx, finalizeParams(fn, _params));
    };
    return fn;
  };
  var _safeEncode = (_Err) => (schema, value, _ctx) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return _safeParse(_Err)(schema, value, ctx);
  };
  var _safeDecode = (_Err) => (schema, value, _ctx) => {
    return _safeParse(_Err)(schema, value, _ctx);
  };
  var _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return _safeParseAsync(_Err)(schema, value, ctx);
  };
  var _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
    return _safeParseAsync(_Err)(schema, value, _ctx);
  };

  // node_modules/zod/v4/core/regexes.js
  var cuid = /^[cC][0-9a-z]{6,}$/;
  var cuid2 = /^[0-9a-z]+$/;
  var ulid = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/;
  var xid = /^[0-9a-vA-V]{20}$/;
  var ksuid = /^[A-Za-z0-9]{27}$/;
  var nanoid = /^[a-zA-Z0-9_-]{21}$/;
  function nanoidOfLength(length) {
    return new RegExp(`^[a-zA-Z0-9_-]{${length}}$`);
  }
  var duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
  var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
  var uuid = (version2) => {
    if (!version2)
      return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
    return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version2}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
  };
  var email = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
  var _emoji = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
  function emoji() {
    return new RegExp(_emoji, "u");
  }
  var ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
  var ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
  var cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
  var cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
  var base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
  var base64url = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/;
  var httpProtocol = /^https?$/;
  var e164 = /^\+[1-9]\d{6,14}$/;
  var dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
  function anchor(source) {
    return new RegExp(`^${source}$`);
  }
  var date = /* @__PURE__ */ anchor(dateSource);
  function timeSource(args) {
    const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
    const regex = typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : args.seconds ? `${hhmm}:[0-5]\\d(?:\\.\\d+)?` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
    return regex;
  }
  function time(args) {
    return new RegExp(`^${timeSource(args)}$`);
  }
  function datetime(args) {
    const opts = ["Z"];
    if (args.offset)
      opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
    const qualified = `${timeSource({ precision: args.precision, seconds: true })}(?:${opts.join("|")})`;
    const timeRegex = args.local ? `${qualified}|${timeSource({ precision: args.precision })}` : qualified;
    return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
  }
  var anyString = /^[\s\S]{0,}$/;
  var number = /^-?\d+(?:\.\d+)?$/;
  var boolean = /^(?:true|false)$/i;
  var lowercase = /^[^A-Z]*$/;
  var uppercase = /^[^a-z]*$/;

  // node_modules/zod/v4/core/checks.js
  var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
    var _a4;
    inst._zod ?? (inst._zod = {});
    inst._zod.def = def;
    (_a4 = inst._zod).onattach ?? (_a4.onattach = []);
  });
  var _whenHasLength = (payload) => {
    const val = payload.value;
    return !nullish(val) && val.length !== void 0;
  };
  var numericOriginMap = {
    number: "number",
    bigint: "bigint",
    object: "date"
  };
  var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
    $ZodCheck.init(inst, def);
    const origin2 = numericOriginMap[typeof def.value];
    inst._zod.check = (payload) => {
      if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
        return;
      }
      payload.issues.push({
        origin: numericOriginMap[typeof payload.value] ?? origin2,
        code: "too_big",
        maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
        input: payload.value,
        inclusive: def.inclusive,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
    $ZodCheck.init(inst, def);
    const origin2 = numericOriginMap[typeof def.value];
    inst._zod.check = (payload) => {
      if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
        return;
      }
      payload.issues.push({
        origin: numericOriginMap[typeof payload.value] ?? origin2,
        code: "too_small",
        minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
        input: payload.value,
        inclusive: def.inclusive,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckMultipleOf = /* @__PURE__ */ $constructor("$ZodCheckMultipleOf", (inst, def) => {
    $ZodCheck.init(inst, def);
    inst._zod.check = (payload) => {
      if (typeof payload.value !== typeof def.value)
        throw new Error("Cannot mix number and bigint in multiple_of check.");
      const isMultiple = typeof payload.value === "bigint" ? (
        // `value % 0n` throws, and nothing is a multiple of zero — the number branch already fails this way via NaN
        def.value !== BigInt(0) && payload.value % def.value === BigInt(0)
      ) : floatSafeRemainder(payload.value, def.value) === 0;
      if (isMultiple)
        return;
      payload.issues.push({
        origin: typeof payload.value,
        code: "not_multiple_of",
        divisor: def.value,
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
    $ZodCheck.init(inst, def);
    def.format = def.format || "float64";
    const isInt = def.format?.includes("int");
    const origin2 = isInt ? "int" : "number";
    const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
    inst._zod.check = (payload) => {
      const input = payload.value;
      if (isInt) {
        if (!Number.isInteger(input)) {
          payload.issues.push({
            expected: origin2,
            format: def.format,
            code: "invalid_type",
            continue: false,
            input,
            inst
          });
          return;
        }
        if (!Number.isSafeInteger(input)) {
          if (input > 0) {
            payload.issues.push({
              input,
              code: "too_big",
              maximum: Number.MAX_SAFE_INTEGER,
              note: "Integers must be within the safe integer range.",
              inst,
              origin: origin2,
              inclusive: true,
              continue: !def.abort
            });
          } else {
            payload.issues.push({
              input,
              code: "too_small",
              minimum: Number.MIN_SAFE_INTEGER,
              note: "Integers must be within the safe integer range.",
              inst,
              origin: origin2,
              inclusive: true,
              continue: !def.abort
            });
          }
          return;
        }
      }
      if (input < minimum) {
        payload.issues.push({
          origin: "number",
          input,
          code: "too_small",
          minimum,
          inclusive: true,
          inst,
          continue: !def.abort
        });
      }
      if (input > maximum) {
        payload.issues.push({
          origin: "number",
          input,
          code: "too_big",
          maximum,
          inclusive: true,
          inst,
          continue: !def.abort
        });
      }
    };
  });
  var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
    var _a4;
    $ZodCheck.init(inst, def);
    (_a4 = inst._zod.def).when ?? (_a4.when = _whenHasLength);
    inst._zod.check = (payload) => {
      const input = payload.value;
      const units = input.length;
      const length = typeof input === "string" && units > def.maximum ? codePointLength(input) : units;
      if (length <= def.maximum)
        return;
      const origin2 = getLengthableOrigin(input);
      payload.issues.push({
        origin: origin2,
        code: "too_big",
        maximum: def.maximum,
        inclusive: true,
        input,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
    var _a4;
    $ZodCheck.init(inst, def);
    (_a4 = inst._zod.def).when ?? (_a4.when = _whenHasLength);
    inst._zod.check = (payload) => {
      const input = payload.value;
      const units = input.length;
      const length = typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units;
      if (length >= def.minimum)
        return;
      const origin2 = getLengthableOrigin(input);
      payload.issues.push({
        origin: origin2,
        code: "too_small",
        minimum: def.minimum,
        inclusive: true,
        input,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckLengthEquals = /* @__PURE__ */ $constructor("$ZodCheckLengthEquals", (inst, def) => {
    var _a4;
    $ZodCheck.init(inst, def);
    (_a4 = inst._zod.def).when ?? (_a4.when = _whenHasLength);
    inst._zod.check = (payload) => {
      const input = payload.value;
      const units = input.length;
      const length = typeof input === "string" && units >= def.length && units <= def.length * 2 ? codePointLength(input) : units;
      if (length === def.length)
        return;
      const origin2 = getLengthableOrigin(input);
      const tooBig = length > def.length;
      payload.issues.push({
        origin: origin2,
        ...tooBig ? { code: "too_big", maximum: def.length } : { code: "too_small", minimum: def.length },
        inclusive: true,
        exact: true,
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
    var _a4, _b;
    $ZodCheck.init(inst, def);
    if (def.pattern)
      (_a4 = inst._zod).check ?? (_a4.check = (payload) => {
        def.pattern.lastIndex = 0;
        if (def.pattern.test(payload.value))
          return;
        payload.issues.push({
          origin: "string",
          code: "invalid_format",
          format: def.format,
          input: payload.value,
          ...def.pattern ? { pattern: def.pattern.toString() } : {},
          inst,
          continue: !def.abort
        });
      });
    else
      (_b = inst._zod).check ?? (_b.check = () => {
      });
  });
  var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
    $ZodCheckStringFormat.init(inst, def);
    inst._zod.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: "regex",
        input: payload.value,
        pattern: def.pattern.toString(),
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckLowerCase = /* @__PURE__ */ $constructor("$ZodCheckLowerCase", (inst, def) => {
    def.pattern ?? (def.pattern = lowercase);
    $ZodCheckStringFormat.init(inst, def);
  });
  var $ZodCheckUpperCase = /* @__PURE__ */ $constructor("$ZodCheckUpperCase", (inst, def) => {
    def.pattern ?? (def.pattern = uppercase);
    $ZodCheckStringFormat.init(inst, def);
  });
  var $ZodCheckIncludes = /* @__PURE__ */ $constructor("$ZodCheckIncludes", (inst, def) => {
    $ZodCheck.init(inst, def);
    const escapedRegex = escapeRegex(def.includes);
    const pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position},}${escapedRegex}` : escapedRegex);
    def.pattern = pattern;
    inst._zod.check = (payload) => {
      if (payload.value.includes(def.includes, def.position))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: "includes",
        includes: def.includes,
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckStartsWith = /* @__PURE__ */ $constructor("$ZodCheckStartsWith", (inst, def) => {
    $ZodCheck.init(inst, def);
    const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
    def.pattern ?? (def.pattern = pattern);
    inst._zod.check = (payload) => {
      if (payload.value.startsWith(def.prefix))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: "starts_with",
        prefix: def.prefix,
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckEndsWith = /* @__PURE__ */ $constructor("$ZodCheckEndsWith", (inst, def) => {
    $ZodCheck.init(inst, def);
    const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
    def.pattern ?? (def.pattern = pattern);
    inst._zod.check = (payload) => {
      if (payload.value.endsWith(def.suffix))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: "ends_with",
        suffix: def.suffix,
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodCheckOverwrite = /* @__PURE__ */ $constructor("$ZodCheckOverwrite", (inst, def) => {
    $ZodCheck.init(inst, def);
    inst._zod.check = (payload) => {
      payload.value = def.tx(payload.value);
    };
  });

  // node_modules/zod/v4/core/doc.js
  var Doc = class {
    constructor(args = [], closed = {}) {
      this.content = [];
      this.indent = 0;
      this.args = args;
      this.closed = closed;
    }
    // the compiler catches a child's throw and keeps writing into this doc, so the indent has to unwind with it
    indented(fn) {
      this.indent += 1;
      try {
        fn(this);
      } finally {
        this.indent -= 1;
      }
    }
    write(arg) {
      if (typeof arg === "function") {
        arg(this, { execution: "sync" });
        arg(this, { execution: "async" });
        return;
      }
      const content = arg;
      const lines = content.split("\n").filter((x) => x);
      const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
      const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
      for (const line of dedented) {
        this.content.push(line);
      }
    }
    compile() {
      const F = Function;
      const content = this?.content ?? [``];
      const factory = new F(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {
${content.join("\n")}
};`);
      return factory(...Object.values(this.closed));
    }
  };

  // node_modules/zod/v4/core/versions.js
  var version = {
    major: 4,
    minor: 6,
    patch: 7
  };

  // node_modules/zod/v4/core/schemas.js
  var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
    var _a4;
    inst ?? (inst = {});
    inst._zod.def = def;
    inst._zod.bag = inst._zod.bag || {};
    inst._zod.version = version;
    const defChecks = inst._zod.def.checks;
    const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
    for (const ch of checks) {
      for (const fn of ch._zod.onattach) {
        fn(inst);
      }
    }
    if (checks.length === 0) {
      (_a4 = inst._zod).deferred ?? (_a4.deferred = []);
      inst._zod.deferred?.push(() => {
        inst._zod.run = inst._zod.parse;
      });
    } else {
      const runChecks = (payload, checks2, ctx) => {
        if (payload.memo)
          return payload;
        let isAborted = aborted(payload);
        let asyncResult;
        for (const ch of checks2) {
          if (ch._zod.def.when) {
            if (explicitlyAborted(payload))
              continue;
            const shouldRun = ch._zod.def.when(payload);
            if (!shouldRun)
              continue;
          } else if (isAborted) {
            continue;
          }
          const currLen = payload.issues.length;
          const _ = ch._zod.check(payload);
          if (_ instanceof Promise && ctx?.async === false) {
            throw new $ZodAsyncError();
          }
          if (asyncResult || _ instanceof Promise) {
            asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
              await _;
              const nextLen = payload.issues.length;
              if (nextLen === currLen)
                return;
              attachSchema(payload.issues, currLen, inst);
              if (!isAborted)
                isAborted = aborted(payload, currLen);
            });
          } else {
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              continue;
            attachSchema(payload.issues, currLen, inst);
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          }
        }
        if (asyncResult) {
          return asyncResult.then(() => {
            return payload;
          });
        }
        return payload;
      };
      const handleCanaryResult = (canary, payload, ctx) => {
        if (aborted(canary)) {
          canary.aborted = true;
          return canary;
        }
        const checkResult = runChecks(payload, checks, ctx);
        if (checkResult instanceof Promise) {
          if (ctx.async === false)
            throw new $ZodAsyncError();
          return checkResult.then((checkResult2) => inst._zod.parse(checkResult2, ctx));
        }
        return inst._zod.parse(checkResult, ctx);
      };
      inst._zod.run = (payload, ctx) => {
        if (ctx.skipChecks) {
          return inst._zod.parse(payload, ctx);
        }
        if (ctx.direction === "backward") {
          const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
          if (canary instanceof Promise) {
            return canary.then((canary2) => {
              return handleCanaryResult(canary2, payload, ctx);
            });
          }
          return handleCanaryResult(canary, payload, ctx);
        }
        const result = inst._zod.parse(payload, ctx);
        if (result instanceof Promise) {
          if (ctx.async === false)
            throw new $ZodAsyncError();
          return result.then((result2) => runChecks(result2, checks, ctx));
        }
        return runChecks(result, checks, ctx);
      };
    }
  }, {
    // Wrappers extend this by installing a richer factory over it; reading it eagerly would defeat the laziness.
    get "~standard"() {
      return hide(this, "~standard", standardProps(this));
    },
    set "~standard"(value) {
      own(this, "~standard", value);
    }
  });
  var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
  async function validateAsync2(inst, value) {
    const ctx = { async: true };
    return toStandardResult(await inst._zod.run({ value, issues: [] }, ctx), ctx);
  }
  function standardProps(inst) {
    return {
      validate: (value) => {
        const ctx = { async: false };
        try {
          const r = inst._zod.run({ value, issues: [] }, ctx);
          if (!(r instanceof Promise))
            return toStandardResult(r, ctx);
        } catch (_) {
        }
        return validateAsync2(inst, value);
      },
      vendor: "zod",
      version: 1
    };
  }
  var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.pattern = def.pattern ?? anyString;
    inst._zod.parse = (payload, _) => {
      if (def.coerce)
        try {
          payload.value = String(payload.value);
        } catch (_2) {
        }
      if (typeof payload.value === "string")
        return payload;
      payload.issues.push({
        expected: "string",
        code: "invalid_type",
        input: payload.value,
        inst
      });
      return payload;
    };
  });
  var $ZodStringFormat = /* @__PURE__ */ $constructor("$ZodStringFormat", (inst, def) => {
    $ZodCheckStringFormat.init(inst, def);
    $ZodString.init(inst, def);
  });
  var $ZodGUID = /* @__PURE__ */ $constructor("$ZodGUID", (inst, def) => {
    def.pattern ?? (def.pattern = guid);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodUUID = /* @__PURE__ */ $constructor("$ZodUUID", (inst, def) => {
    if (def.version) {
      const versionMap = {
        v1: 1,
        v2: 2,
        v3: 3,
        v4: 4,
        v5: 5,
        v6: 6,
        v7: 7,
        v8: 8
      };
      const v = versionMap[def.version];
      if (v === void 0)
        throw new Error(`Invalid UUID version: "${def.version}"`);
      def.pattern ?? (def.pattern = uuid(v));
    } else
      def.pattern ?? (def.pattern = uuid());
    $ZodStringFormat.init(inst, def);
  });
  var $ZodEmail = /* @__PURE__ */ $constructor("$ZodEmail", (inst, def) => {
    def.pattern ?? (def.pattern = email);
    $ZodStringFormat.init(inst, def);
  });
  var URL_BAD_FORMAT = 1;
  var URL_UNPARSEABLE = 2;
  function canParseURL(input) {
    try {
      if (typeof URL !== "undefined" && typeof URL.canParse === "function")
        return URL.canParse(input);
      new URL(input);
      return true;
    } catch {
      return false;
    }
  }
  function validateURL(trimmed, def) {
    if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) {
      return canParseURL(trimmed) || URL_UNPARSEABLE;
    }
    return parseURLObject(trimmed, def);
  }
  function parseURLObject(trimmed, def) {
    if (!def.normalize && def.protocol?.source === httpProtocol.source && !/^https?:\/\//i.test(trimmed)) {
      return URL_BAD_FORMAT;
    }
    try {
      if (typeof URL !== "undefined") {
        const URLStatic = URL;
        if (typeof URLStatic.parse === "function")
          return URLStatic.parse(trimmed) ?? URL_UNPARSEABLE;
      }
      return new URL(trimmed);
    } catch {
      return URL_UNPARSEABLE;
    }
  }
  var asciiTabOrNewline = /[\t\n\r]/g;
  function stripTabAndNewline(value) {
    return value.replace(asciiTabOrNewline, "");
  }
  function urlHostnameOk(url, hostname) {
    hostname.lastIndex = 0;
    return hostname.test(url.hostname);
  }
  function urlProtocolOk(url, protocol) {
    protocol.lastIndex = 0;
    return protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol);
  }
  var $ZodURL = /* @__PURE__ */ $constructor("$ZodURL", (inst, def) => {
    $ZodStringFormat.init(inst, def);
    inst._zod.check = (payload) => {
      try {
        const trimmed = payload.value.trim();
        const url = validateURL(trimmed, def);
        if (url === URL_BAD_FORMAT) {
          payload.issues.push({
            code: "invalid_format",
            format: "url",
            note: "Invalid URL format",
            input: payload.value,
            inst,
            continue: !def.abort
          });
          return;
        }
        if (url === URL_UNPARSEABLE) {
          payload.issues.push({
            code: "invalid_format",
            format: "url",
            input: payload.value,
            inst,
            continue: !def.abort
          });
          return;
        }
        if (url === true) {
          payload.value = stripTabAndNewline(trimmed);
          return;
        }
        if (def.hostname && !urlHostnameOk(url, def.hostname)) {
          payload.issues.push({
            code: "invalid_format",
            format: "url",
            note: "Invalid hostname",
            pattern: def.hostname.source,
            input: payload.value,
            inst,
            continue: !def.abort
          });
        }
        if (def.protocol && !urlProtocolOk(url, def.protocol)) {
          payload.issues.push({
            code: "invalid_format",
            format: "url",
            note: "Invalid protocol",
            pattern: def.protocol.source,
            input: payload.value,
            inst,
            continue: !def.abort
          });
        }
        payload.value = def.normalize ? url.href : stripTabAndNewline(trimmed);
        return;
      } catch (_) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
    };
  });
  var $ZodEmoji = /* @__PURE__ */ $constructor("$ZodEmoji", (inst, def) => {
    def.pattern ?? (def.pattern = emoji());
    $ZodStringFormat.init(inst, def);
  });
  var $ZodNanoID = /* @__PURE__ */ $constructor("$ZodNanoID", (inst, def) => {
    if (def.length !== void 0 && (!Number.isInteger(def.length) || def.length < 1))
      throw new Error(`Invalid nanoid length: ${def.length}`);
    def.pattern ?? (def.pattern = def.length === void 0 ? nanoid : nanoidOfLength(def.length));
    $ZodStringFormat.init(inst, def);
  });
  var $ZodCUID = /* @__PURE__ */ $constructor("$ZodCUID", (inst, def) => {
    def.pattern ?? (def.pattern = cuid);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodCUID2 = /* @__PURE__ */ $constructor("$ZodCUID2", (inst, def) => {
    def.pattern ?? (def.pattern = cuid2);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodULID = /* @__PURE__ */ $constructor("$ZodULID", (inst, def) => {
    def.pattern ?? (def.pattern = ulid);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodXID = /* @__PURE__ */ $constructor("$ZodXID", (inst, def) => {
    def.pattern ?? (def.pattern = xid);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodKSUID = /* @__PURE__ */ $constructor("$ZodKSUID", (inst, def) => {
    def.pattern ?? (def.pattern = ksuid);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodISODateTime = /* @__PURE__ */ $constructor("$ZodISODateTime", (inst, def) => {
    def.pattern ?? (def.pattern = datetime(def));
    $ZodStringFormat.init(inst, def);
  });
  var $ZodISODate = /* @__PURE__ */ $constructor("$ZodISODate", (inst, def) => {
    def.pattern ?? (def.pattern = date);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodISOTime = /* @__PURE__ */ $constructor("$ZodISOTime", (inst, def) => {
    def.pattern ?? (def.pattern = time(def));
    $ZodStringFormat.init(inst, def);
  });
  var $ZodISODuration = /* @__PURE__ */ $constructor("$ZodISODuration", (inst, def) => {
    def.pattern ?? (def.pattern = duration);
    $ZodStringFormat.init(inst, def);
  });
  var $ZodIPv4 = /* @__PURE__ */ $constructor("$ZodIPv4", (inst, def) => {
    def.pattern ?? (def.pattern = ipv4);
    $ZodStringFormat.init(inst, def);
  });
  var ipv6Alphabet = /^[0-9a-fA-F:.]+$/;
  function isValidIPv6(value) {
    if (!ipv6Alphabet.test(value))
      return false;
    return canParseURL(`http://[${value}]`);
  }
  var $ZodIPv6 = /* @__PURE__ */ $constructor("$ZodIPv6", (inst, def) => {
    def.pattern ?? (def.pattern = ipv6);
    $ZodStringFormat.init(inst, def);
    inst._zod.check = (payload) => {
      if (!isValidIPv6(payload.value)) {
        payload.issues.push({
          code: "invalid_format",
          format: "ipv6",
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
    };
  });
  var $ZodCIDRv4 = /* @__PURE__ */ $constructor("$ZodCIDRv4", (inst, def) => {
    def.pattern ?? (def.pattern = cidrv4);
    $ZodStringFormat.init(inst, def);
  });
  function isValidCIDRv6(value) {
    const parts = value.split("/");
    if (parts.length !== 2)
      return false;
    const [address, prefix] = parts;
    if (!prefix)
      return false;
    const prefixNum = Number(prefix);
    if (`${prefixNum}` !== prefix)
      return false;
    if (prefixNum < 0 || prefixNum > 128)
      return false;
    return isValidIPv6(address);
  }
  var $ZodCIDRv6 = /* @__PURE__ */ $constructor("$ZodCIDRv6", (inst, def) => {
    def.pattern ?? (def.pattern = cidrv6);
    $ZodStringFormat.init(inst, def);
    inst._zod.check = (payload) => {
      if (!isValidCIDRv6(payload.value)) {
        payload.issues.push({
          code: "invalid_format",
          format: "cidrv6",
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
    };
  });
  function isValidBase64(data) {
    if (data === "")
      return true;
    if (/\s/.test(data))
      return false;
    if (data.length % 4 !== 0)
      return false;
    try {
      atob(data);
      return true;
    } catch {
      return false;
    }
  }
  var base64Charset = /^[0-9a-zA-Z+/]*={0,2}$/;
  var $ZodBase64 = /* @__PURE__ */ $constructor("$ZodBase64", (inst, def) => {
    def.pattern ?? (def.pattern = base64Charset);
    $ZodStringFormat.init(inst, def);
    inst._zod.check = (payload) => {
      if (isValidBase64(payload.value))
        return;
      payload.issues.push({
        code: "invalid_format",
        format: "base64",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var base64urlCharset = /^[A-Za-z0-9_-]*$/;
  function isValidBase64URL(data) {
    if (!base64urlCharset.test(data))
      return false;
    const base642 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
    const padded = base642.padEnd(Math.ceil(base642.length / 4) * 4, "=");
    return isValidBase64(padded);
  }
  var $ZodBase64URL = /* @__PURE__ */ $constructor("$ZodBase64URL", (inst, def) => {
    def.pattern ?? (def.pattern = base64urlCharset);
    $ZodStringFormat.init(inst, def);
    inst._zod.check = (payload) => {
      if (isValidBase64URL(payload.value))
        return;
      payload.issues.push({
        code: "invalid_format",
        format: "base64url",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodE164 = /* @__PURE__ */ $constructor("$ZodE164", (inst, def) => {
    def.pattern ?? (def.pattern = e164);
    $ZodStringFormat.init(inst, def);
  });
  function isValidJWT(token, algorithm = null) {
    try {
      const tokensParts = token.split(".");
      if (tokensParts.length !== 3)
        return false;
      const [header] = tokensParts;
      if (!header)
        return false;
      const parsedHeader = JSON.parse(atob(header));
      if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT")
        return false;
      if (!parsedHeader.alg)
        return false;
      if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm))
        return false;
      return true;
    } catch {
      return false;
    }
  }
  var $ZodJWT = /* @__PURE__ */ $constructor("$ZodJWT", (inst, def) => {
    $ZodStringFormat.init(inst, def);
    inst._zod.check = (payload) => {
      if (isValidJWT(payload.value, def.alg))
        return;
      payload.issues.push({
        code: "invalid_format",
        format: "jwt",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    };
  });
  var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.pattern = number;
    inst._zod.parse = (payload, _ctx) => {
      if (def.coerce)
        try {
          payload.value = Number(payload.value);
        } catch (_) {
        }
      const input = payload.value;
      if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) {
        return payload;
      }
      const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : void 0 : void 0;
      payload.issues.push({
        expected: "number",
        code: "invalid_type",
        input,
        inst,
        ...received ? { received } : {}
      });
      return payload;
    };
  });
  var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
    $ZodCheckNumberFormat.init(inst, def);
    $ZodNumber.init(inst, def);
  });
  var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.pattern = boolean;
    inst._zod.parse = (payload, _ctx) => {
      if (def.coerce)
        try {
          payload.value = Boolean(payload.value);
        } catch (_) {
        }
      const input = payload.value;
      if (typeof input === "boolean")
        return payload;
      payload.issues.push({
        expected: "boolean",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    };
  });
  var $ZodUnknown = /* @__PURE__ */ $constructor("$ZodUnknown", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.parse = (payload) => payload;
  });
  var $ZodNever = /* @__PURE__ */ $constructor("$ZodNever", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.parse = (payload, _ctx) => {
      payload.issues.push({
        expected: "never",
        code: "invalid_type",
        input: payload.value,
        inst
      });
      return payload;
    };
  });
  function capSize(inst, size) {
    const caps = sizeCaps(inst._zod.def.checks);
    if (!caps.length)
      return;
    const cap = Math.min(...caps.map((c) => c[0]));
    const parse2 = inst._zod.parse;
    inst._zod.parse = (payload, ctx) => {
      const n = size(payload.value);
      if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
        for (const [max, ch] of sizeCaps(inst._zod.def.checks)) {
          if (n > max && ch._zod.def.when(payload)) {
            const start2 = payload.issues.length;
            ch._zod.check(payload);
            payload.issues[start2].continue = false;
            attachSchema(payload.issues, start2, inst);
            return payload;
          }
        }
      }
      return parse2(payload, ctx);
    };
  }
  var arraySize = (input) => Array.isArray(input) ? input.length : -1;
  function handleArrayResult(result, final, index) {
    if (result.issues.length) {
      final.issues.push(...prefixIssues(index, result.issues));
    }
    final.value[index] = result.value;
  }
  var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
    $ZodType.init(inst, def);
    const memo2 = globalConfig.memoizer;
    memo2?.attach(inst);
    inst._zod.parse = (payload, ctx) => {
      const input = payload.value;
      if (!Array.isArray(input)) {
        payload.issues.push({
          expected: "array",
          code: "invalid_type",
          input,
          inst
        });
        return payload;
      }
      payload.value = memo2 ? memo2.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
      const proms = [];
      const abortEarly = ctx?.abortEarly;
      for (let i2 = 0; i2 < input.length; i2++) {
        const item = input[i2];
        const result = def.element._zod.run({
          value: item,
          issues: []
        }, ctx);
        if (result instanceof Promise) {
          proms.push(result.then((result2) => handleArrayResult(result2, payload, i2)));
        } else {
          handleArrayResult(result, payload, i2);
          if (abortEarly && result.issues.length !== 0 && aborted(result))
            break;
        }
      }
      if (proms.length) {
        return Promise.all(proms).then(() => payload);
      }
      return payload;
    };
    capSize(inst, arraySize);
  });
  function handlePropertyResult(result, final, key, input, optin, optout) {
    const isPresent = key in input;
    const isOptionalOut = optout === "optional";
    if (!isPresent && isOptionalOut && optin === "optional") {
      return;
    }
    if (result.issues.length) {
      if (optin !== void 0 && isOptionalOut && !isPresent) {
        return;
      }
      final.issues.push(...prefixIssues(key, result.issues));
    }
    if (!isPresent && optin === void 0) {
      if (!result.issues.length) {
        final.issues.push({
          code: "invalid_type",
          expected: "nonoptional",
          input: void 0,
          path: [key]
        });
      }
      return;
    }
    if (result.value === void 0) {
      if (isPresent || optin === "defaulted" && !isOptionalOut) {
        final.value[key] = void 0;
      }
    } else {
      final.value[key] = result.value;
    }
  }
  var NO_SYMBOL_KEYS = [];
  function normalizeDef(def) {
    const keys2 = Object.keys(def.shape);
    const ownSymbols = Object.getOwnPropertySymbols(def.shape);
    const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
    const allKeys = symbolKeys.length ? [...keys2, ...symbolKeys] : keys2;
    for (const k of allKeys) {
      if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
        throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
      }
    }
    const okeys = optionalKeys(def.shape);
    return {
      ...def,
      allKeys,
      symbolKeys,
      // string-only: handleCatchall matches it against `for...in`, which never yields a symbol
      keySet: new Set(keys2),
      numKeys: keys2.length,
      optionalKeys: new Set(okeys)
    };
  }
  function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
    const unrecognized = [];
    const keySet = def.keySet;
    const _catchall = def.catchall._zod;
    const t = _catchall.def.type;
    const optin = _catchall.optin;
    const optout = _catchall.optout;
    let seen = 0;
    for (const key in input) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      if (keySet.has(key))
        continue;
      if (key === "__proto__") {
        if (t === "never")
          unrecognized.push(key);
        continue;
      }
      if (t === "never") {
        unrecognized.push(key);
        continue;
      }
      const r = _catchall.run({ value: input[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
      } else {
        handlePropertyResult(r, payload, key, input, optin, optout);
      }
    }
    if (unrecognized.length) {
      payload.issues.push({
        code: "unrecognized_keys",
        keys: unrecognized,
        input,
        inst,
        // Describes the shape of the input, not the validity of the parsed value, so it never aborts. The parse still fails; the schema's own checks just get to run first, and an enclosing intersection can reconcile the key against a sibling operand.
        continue: true
      });
    }
    if (!proms.length)
      return payload;
    return Promise.all(proms).then(() => {
      return payload;
    });
  }
  var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
    $ZodType.init(inst, def);
    const desc = Object.getOwnPropertyDescriptor(def, "shape");
    const sh = desc?.get ? desc.get.raw : def.shape ?? {};
    if (sh) {
      const get = () => {
        const newSh = { ...sh };
        Object.defineProperty(def, "shape", { value: newSh });
        get.raw = newSh;
        return newSh;
      };
      get.raw = sh;
      Object.defineProperty(def, "shape", { get });
    }
    const _normalized = cached(() => normalizeDef(def));
    defineLazyInternal(inst, "propValues", (zod) => {
      const shape = zod.def.shape;
      const propValues = {};
      for (const key in shape) {
        const field = shape[key]._zod;
        if (field.values) {
          if (!Object.prototype.hasOwnProperty.call(propValues, key)) {
            assignProp(propValues, key, /* @__PURE__ */ new Set());
          }
          for (const v of field.values)
            propValues[key].add(v);
          if (field.optin !== void 0)
            propValues[key].add(void 0);
        }
      }
      return propValues;
    });
    const isObject2 = isObject;
    const catchall = def.catchall;
    let value;
    const memo2 = globalConfig.memoizer;
    memo2?.attach(inst);
    inst._zod.parse = (payload, ctx) => {
      value ?? (value = _normalized.value);
      const input = payload.value;
      if (!isObject2(input)) {
        payload.issues.push({
          expected: "object",
          code: "invalid_type",
          input,
          inst
        });
        return payload;
      }
      payload.value = memo2 ? memo2.alloc(inst, payload, {}, ctx) : {};
      const proms = [];
      const shape = value.shape;
      const abortEarly = ctx?.abortEarly;
      let seen = payload.issues.length;
      for (const key of value.allKeys) {
        if (abortEarly && payload.issues.length !== seen) {
          if (aborted(payload, seen))
            break;
          seen = payload.issues.length;
        }
        if (key === "__proto__")
          continue;
        const el = shape[key];
        const optin = el._zod.optin;
        const optout = el._zod.optout;
        const r = el._zod.run({ value: input[key], issues: [] }, ctx);
        if (r instanceof Promise) {
          proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
        } else {
          handlePropertyResult(r, payload, key, input, optin, optout);
        }
      }
      if (!catchall) {
        return proms.length ? Promise.all(proms).then(() => payload) : payload;
      }
      return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
    };
  });
  var $ZodObjectJIT = /* @__PURE__ */ $constructor("$ZodObjectJIT", (inst, def) => {
    $ZodObject.init(inst, def);
    const superParse = inst._zod.parse;
    const _normalized = cached(() => normalizeDef(def));
    const memo2 = globalConfig.memoizer;
    const generateFastpass = (shape) => {
      const normalized = _normalized.value;
      const syms = normalized.symbolKeys;
      const doc = new Doc(["payload", "ctx"], { shape, inst, memo: memo2, syms });
      const parseStr = (k) => `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
      const prefixStr = (id2, k) => `
          let ${id2}_ab = false;
          for (let i = 0; i < ${id2}.issues.length; i++) {
            const iss = ${id2}.issues[i];
            iss.path = iss.path ? [${k}, ...iss.path] : [${k}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${id2}_ab = true;
          }
          if (${id2}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
      doc.write(`const input = payload.value;`);
      const ids = /* @__PURE__ */ Object.create(null);
      let counter = 0;
      for (const key of normalized.allKeys) {
        ids[key] = `key_${counter++}`;
      }
      doc.write(memo2 ? `const newResult = memo.alloc(inst, payload, {}, ctx);` : `const newResult = {};`);
      for (const key of normalized.allKeys) {
        if (key === "__proto__")
          continue;
        const id2 = ids[key];
        const k = typeof key === "symbol" ? `syms[${syms.indexOf(key)}]` : esc(key);
        const isPresent = `${k} in input`;
        const schema = shape[key];
        const optin = schema?._zod?.optin;
        const isOptionalIn = optin !== void 0;
        const isOptionalOut = schema?._zod?.optout === "optional";
        doc.write(`const ${id2} = ${parseStr(k)};`);
        if (isOptionalIn && isOptionalOut) {
          const assign2 = optin === "optional" ? `${id2}_present` : `${id2}.value !== undefined || ${id2}_present`;
          doc.write(`
        const ${id2}_present = ${isPresent};
        if (!${id2}.issues.length || ${id2}_present) {
          if (${id2}.issues.length) {${prefixStr(id2, k)}
          }

          if (${assign2}) {
            newResult[${k}] = ${id2}.value;
          }
        }

      `);
        } else if (!isOptionalIn) {
          doc.write(`
        const ${id2}_present = ${isPresent};
        if (${id2}.issues.length) {${prefixStr(id2, k)}
        }
        if (!${id2}_present && !${id2}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${id2}_present) {
          newResult[${k}] = ${id2}.value;
        }

      `);
        } else {
          doc.write(`
        if (${id2}.issues.length) {${prefixStr(id2, k)}
        }
      `);
          if (optin === "defaulted") {
            doc.write(`newResult[${k}] = ${id2}.value;`);
          } else {
            doc.write(`
        if (${id2}.value !== undefined || ${isPresent}) {
          newResult[${k}] = ${id2}.value;
        }
      `);
          }
        }
      }
      doc.write(`payload.value = newResult;`);
      doc.write(`return payload;`);
      return doc.compile();
    };
    let fastpass;
    const isObject2 = isObject;
    const jit = !globalConfig.jitless;
    const allowsEval2 = allowsEval;
    const fastEnabled = jit && allowsEval2.value;
    const catchall = def.catchall;
    let value;
    inst._zod.parse = (payload, ctx) => {
      value ?? (value = _normalized.value);
      const input = payload.value;
      if (!isObject2(input)) {
        payload.issues.push({
          expected: "object",
          code: "invalid_type",
          input,
          inst
        });
        return payload;
      }
      if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
        if (!fastpass)
          fastpass = generateFastpass(def.shape);
        payload = fastpass(payload, ctx);
        if (!catchall)
          return payload;
        return handleCatchall([], input, payload, ctx, value, inst, ctx?.abortEarly === true);
      }
      return superParse(payload, ctx);
    };
  });
  function handleUnionResults(results, final, inst, ctx) {
    for (const result of results) {
      if (result.issues.length === 0) {
        final.value = result.value;
        return final;
      }
    }
    const nonaborted = results.filter((r) => !aborted(r));
    if (nonaborted.length === 1) {
      final.value = nonaborted[0].value;
      return nonaborted[0];
    }
    final.issues.push({
      code: "invalid_union",
      input: final.value,
      inst,
      errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
    });
    return final;
  }
  var $ZodUnion = /* @__PURE__ */ $constructor("$ZodUnion", (inst, def) => {
    $ZodType.init(inst, def);
    defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== void 0) ? "optional" : void 0);
    defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
    defineLazyInternal(inst, "values", (zod) => {
      if (zod.def.options.every((o) => o._zod.values)) {
        return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
      }
      return void 0;
    });
    defineLazyInternal(inst, "pattern", (zod) => {
      if (zod.def.options.every((o) => o._zod.pattern)) {
        const patterns = zod.def.options.map((o) => o._zod.pattern);
        return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
      }
      return void 0;
    });
    const first = def.options.length === 1 ? def.options[0]._zod.run : null;
    inst._zod.parse = (payload, ctx) => {
      if (first) {
        return first(payload, ctx);
      }
      let async = false;
      const results = [];
      for (const option of def.options) {
        const result = option._zod.run({
          value: payload.value,
          issues: []
        }, ctx);
        if (result instanceof Promise) {
          results.push(result);
          async = true;
        } else {
          if (result.issues.length === 0)
            return result;
          results.push(result);
        }
      }
      if (!async)
        return handleUnionResults(results, payload, inst, ctx);
      return Promise.all(results).then((results2) => {
        return handleUnionResults(results2, payload, inst, ctx);
      });
    };
  });
  var $ZodIntersection = /* @__PURE__ */ $constructor("$ZodIntersection", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.parse = (payload, ctx) => {
      const input = payload.value;
      const left = def.left._zod.run({ value: input, issues: [] }, ctx);
      const right = def.right._zod.run({ value: input, issues: [] }, ctx);
      const async = left instanceof Promise || right instanceof Promise;
      if (async) {
        return Promise.all([left, right]).then(([left2, right2]) => {
          return handleIntersectionResults(payload, left2, right2);
        });
      }
      return handleIntersectionResults(payload, left, right);
    };
  });
  function mergeValues(a, b) {
    if (a === b) {
      return { valid: true, data: a };
    }
    if (a instanceof Date && b instanceof Date && +a === +b) {
      return { valid: true, data: a };
    }
    if (isPlainObject(a) && isPlainObject(b)) {
      const bKeys = Object.keys(b);
      const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
      const newObj = { ...a, ...b };
      if (Object.prototype.hasOwnProperty.call(newObj, "__proto__"))
        delete newObj.__proto__;
      for (const key of sharedKeys) {
        if (key === "__proto__")
          continue;
        const sharedValue = mergeValues(a[key], b[key]);
        if (!sharedValue.valid) {
          return {
            valid: false,
            mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
          };
        }
        newObj[key] = sharedValue.data;
      }
      return { valid: true, data: newObj };
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) {
        return { valid: false, mergeErrorPath: [] };
      }
      const newArray = [];
      for (let index = 0; index < a.length; index++) {
        const itemA = a[index];
        const itemB = b[index];
        const sharedValue = mergeValues(itemA, itemB);
        if (!sharedValue.valid) {
          return {
            valid: false,
            mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
          };
        }
        newArray.push(sharedValue.data);
      }
      return { valid: true, data: newArray };
    }
    return { valid: false, mergeErrorPath: [] };
  }
  function handleIntersectionResults(result, left, right) {
    const unrecKeys = /* @__PURE__ */ new Map();
    let unrecIssue;
    const keyIssues = /* @__PURE__ */ new Map();
    const collect = (iss, side) => {
      let keys2;
      if (iss.code === "unrecognized_keys" && !iss.path?.length) {
        unrecIssue ?? (unrecIssue = iss);
        keys2 = iss.keys;
      } else if (iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1) {
        const k = String(iss.path[0]);
        if (!keyIssues.has(k))
          keyIssues.set(k, iss);
        keys2 = [k];
      } else {
        return false;
      }
      for (const k of keys2) {
        if (!unrecKeys.has(k))
          unrecKeys.set(k, {});
        unrecKeys.get(k)[side] = true;
      }
      return true;
    };
    for (const iss of left.issues) {
      if (!collect(iss, "l"))
        result.issues.push(iss);
    }
    for (const iss of right.issues) {
      if (!collect(iss, "r"))
        result.issues.push(iss);
    }
    const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
    if (bothKeys.length) {
      const aggregated = unrecIssue ? bothKeys.filter((k) => unrecIssue.keys.includes(k)) : [];
      if (aggregated.length)
        result.issues.push({ ...unrecIssue, keys: aggregated });
      for (const k of bothKeys) {
        if (!aggregated.includes(k) && keyIssues.has(k))
          result.issues.push(keyIssues.get(k));
      }
    }
    const merged = mergeValues(left.value, right.value);
    if (!merged.valid) {
      if (aborted(result))
        return result;
      throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
    }
    result.value = merged.data;
    return result;
  }
  var $ZodEnum = /* @__PURE__ */ $constructor("$ZodEnum", (inst, def) => {
    $ZodType.init(inst, def);
    const values = getEnumValues(def.entries);
    const valuesSet = new Set(values);
    inst._zod.values = valuesSet;
    defineLazyInternal(inst, "pattern", (zod) => {
      const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
      return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
    });
    inst._zod.parse = (payload, _ctx) => {
      const input = payload.value;
      if (valuesSet.has(input)) {
        return payload;
      }
      payload.issues.push({
        code: "invalid_value",
        values,
        input,
        inst
      });
      return payload;
    };
  });
  var $ZodTransform = /* @__PURE__ */ $constructor("$ZodTransform", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.optin = "optional";
    globalConfig.memoizer?.guard(inst);
    inst._zod.parse = (payload, ctx) => {
      if (ctx.direction === "backward") {
        throw new $ZodEncodeError(inst.constructor.name);
      }
      const _out = def.transform(payload.value, payload);
      if (ctx.async) {
        const output = _out instanceof Promise ? _out : Promise.resolve(_out);
        return output.then((output2) => {
          payload.value = output2;
          return payload;
        });
      }
      if (_out instanceof Promise) {
        throw new $ZodAsyncError();
      }
      payload.value = _out;
      return payload;
    };
  });
  function handleOptionalResult(payload, result) {
    payload.value = result.issues.length ? void 0 : result.value;
    return payload;
  }
  var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
    $ZodType.init(inst, def);
    defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
    inst._zod.optout = "optional";
    defineLazyInternal(inst, "values", (zod) => {
      const values = zod.def.innerType._zod.values;
      return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
    });
    defineLazyInternal(inst, "pattern", (zod) => {
      const pattern = zod.def.innerType._zod.pattern;
      return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
    });
    inst._zod.parse = (payload, ctx) => {
      if (payload.value === void 0) {
        if (def.innerType._zod.optin !== "defaulted")
          return payload;
        const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
        if (result instanceof Promise)
          return result.then((result2) => handleOptionalResult(payload, result2));
        return handleOptionalResult(payload, result);
      }
      return def.innerType._zod.run(payload, ctx);
    };
  });
  var $ZodExactOptional = /* @__PURE__ */ $constructor("$ZodExactOptional", (inst, def) => {
    $ZodOptional.init(inst, def);
    defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
    defineLazyInternal(inst, "pattern", (zod) => zod.def.innerType._zod.pattern);
    inst._zod.parse = (payload, ctx) => {
      return def.innerType._zod.run(payload, ctx);
    };
  });
  var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
    $ZodType.init(inst, def);
    defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
    defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
    defineLazyInternal(inst, "pattern", (zod) => {
      const pattern = zod.def.innerType._zod.pattern;
      return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
    });
    defineLazyInternal(inst, "values", (zod) => {
      return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
    });
    inst._zod.parse = (payload, ctx) => {
      if (payload.value === null)
        return payload;
      return def.innerType._zod.run(payload, ctx);
    };
  });
  var $ZodDefault = /* @__PURE__ */ $constructor("$ZodDefault", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.optin = "defaulted";
    defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
    inst._zod.parse = (payload, ctx) => {
      if (ctx.direction === "backward") {
        return def.innerType._zod.run(payload, ctx);
      }
      if (payload.value === void 0) {
        payload.value = def.defaultValue;
        return payload;
      }
      const result = def.innerType._zod.run(payload, ctx);
      if (result instanceof Promise) {
        return result.then((result2) => handleDefaultResult(result2, def));
      }
      return handleDefaultResult(result, def);
    };
  });
  function handleDefaultResult(payload, def) {
    if (payload.value === void 0) {
      payload.value = def.defaultValue;
    }
    return payload;
  }
  var $ZodPrefault = /* @__PURE__ */ $constructor("$ZodPrefault", (inst, def) => {
    $ZodType.init(inst, def);
    inst._zod.optin = "defaulted";
    defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
    inst._zod.parse = (payload, ctx) => {
      if (ctx.direction === "backward") {
        return def.innerType._zod.run(payload, ctx);
      }
      if (payload.value === void 0) {
        payload.value = def.defaultValue;
      }
      return def.innerType._zod.run(payload, ctx);
    };
  });
  var $ZodNonOptional = /* @__PURE__ */ $constructor("$ZodNonOptional", (inst, def) => {
    $ZodType.init(inst, def);
    defineLazyInternal(inst, "values", (zod) => {
      const v = zod.def.innerType._zod.values;
      return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
    });
    inst._zod.parse = (payload, ctx) => {
      const result = def.innerType._zod.run(payload, ctx);
      if (result instanceof Promise) {
        return result.then((result2) => handleNonOptionalResult(result2, inst));
      }
      return handleNonOptionalResult(result, inst);
    };
  });
  function handleNonOptionalResult(payload, inst) {
    if (!payload.issues.length && payload.value === void 0) {
      payload.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: payload.value,
        inst
      });
    }
    return payload;
  }
  function handleCatchResult(payload, result, def, ctx) {
    if (!result.issues.length) {
      payload.value = result.value;
      if (result.memo)
        payload.memo = true;
      return payload;
    }
    payload.value = def.catchValue({
      ...result,
      value: payload.value,
      error: {
        issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config()))
      },
      input: payload.value
    });
    return payload;
  }
  var $ZodCatch = /* @__PURE__ */ $constructor("$ZodCatch", (inst, def) => {
    $ZodType.init(inst, def);
    defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
    defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
    defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
    inst._zod.parse = (payload, ctx) => {
      if (ctx.direction === "backward") {
        return def.innerType._zod.run(payload, ctx);
      }
      const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
      if (result instanceof Promise) {
        return result.then((result2) => handleCatchResult(payload, result2, def, ctx));
      }
      return handleCatchResult(payload, result, def, ctx);
    };
  });
  var $ZodPipe = /* @__PURE__ */ $constructor("$ZodPipe", (inst, def) => {
    $ZodType.init(inst, def);
    defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
    defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
    defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
    defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
    inst._zod.parse = (payload, ctx) => {
      if (ctx.direction === "backward") {
        const right = def.out._zod.run(payload, ctx);
        if (right instanceof Promise) {
          return right.then((right2) => handlePipeResult(right2, def.in, ctx));
        }
        return handlePipeResult(right, def.in, ctx);
      }
      const left = def.in._zod.run(payload, ctx);
      if (left instanceof Promise) {
        return left.then((left2) => handlePipeResult(left2, def.out, ctx));
      }
      return handlePipeResult(left, def.out, ctx);
    };
  });
  function handlePipeResult(left, next, ctx) {
    if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
      left.aborted = true;
      return left;
    }
    return next._zod.run({ value: left.value, issues: left.issues }, ctx);
  }
  var $ZodReadonly = /* @__PURE__ */ $constructor("$ZodReadonly", (inst, def) => {
    $ZodType.init(inst, def);
    defineLazyInternal(inst, "propValues", (zod) => zod.def.innerType._zod.propValues);
    defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
    defineLazyInternal(inst, "optin", (zod) => zod.def.innerType?._zod?.optin);
    defineLazyInternal(inst, "optout", (zod) => zod.def.innerType?._zod?.optout);
    inst._zod.parse = (payload, ctx) => {
      if (ctx.direction === "backward") {
        return def.innerType._zod.run(payload, ctx);
      }
      const result = def.innerType._zod.run(payload, ctx);
      if (result instanceof Promise) {
        return result.then(handleReadonlyResult);
      }
      return handleReadonlyResult(result);
    };
  });
  function handleReadonlyResult(payload) {
    if (!payload.memo)
      payload.value = Object.freeze(payload.value);
    return payload;
  }
  var $ZodCustom = /* @__PURE__ */ $constructor("$ZodCustom", (inst, def) => {
    $ZodCheck.init(inst, def);
    $ZodType.init(inst, def);
    inst._zod.parse = (payload, _) => {
      return payload;
    };
    inst._zod.check = (payload) => {
      const input = payload.value;
      const r = def.fn(input);
      if (r instanceof Promise) {
        return r.then((r2) => handleRefineResult(r2, payload, input, inst));
      }
      handleRefineResult(r, payload, input, inst);
      return;
    };
  });
  function handleRefineResult(result, payload, input, inst) {
    if (!result) {
      const _iss = {
        code: "custom",
        input,
        inst,
        // incorporates params.error into issue reporting
        path: [...inst._zod.def.path ?? []],
        // incorporates params.error into issue reporting
        continue: !inst._zod.def.abort
        // params: inst._zod.def.params,
      };
      if (inst._zod.def.params)
        _iss.params = inst._zod.def.params;
      payload.issues.push(issue(_iss));
    }
  }

  // node_modules/zod/v4/core/memoizer.js
  var $ZodCyclicError = class extends Error {
    constructor() {
      super(`Cannot parse a reference cycle that closes through a transform`);
      this.name = "ZodCyclicError";
    }
  };
  var STATE = "~memo";
  var NO_ISSUES = [];
  function isRef(value) {
    return value !== null && typeof value === "object";
  }
  function cloneIssues(issues) {
    return issues.map((iss) => iss.path ? { ...iss, path: iss.path.slice() } : { ...iss });
  }
  var recursive = /* @__PURE__ */ new WeakMap();
  var NONE = 0;
  var ASSUMED = 1;
  var PROVEN = 2;
  function isRecursive(inst, stack, resolve) {
    const cached2 = recursive.get(inst);
    if (cached2 !== void 0)
      return cached2 ? PROVEN : NONE;
    if (stack.has(inst))
      return PROVEN;
    stack.add(inst);
    let result = NONE;
    const check = (child) => {
      if (result !== PROVEN && child?._zod) {
        const answer = isRecursive(child, stack, resolve);
        if (answer > result)
          result = answer;
      }
    };
    const shape = (sh, spread) => {
      let answer = NONE;
      for (const key of Reflect.ownKeys(sh)) {
        const desc = Object.getOwnPropertyDescriptor(sh, key);
        if (spread && !desc.enumerable)
          continue;
        const child = desc.get ? ASSUMED : desc.value?._zod ? isRecursive(desc.value, stack, resolve) : NONE;
        if (child > answer)
          answer = child;
      }
      return answer;
    };
    const merge3 = (answer) => {
      if (answer > result)
        result = answer;
    };
    const def = inst._zod.def;
    const kind = def.type;
    switch (kind) {
      case "object": {
        const raw = rawShape(def);
        merge3(raw ? shape(raw, true) : ASSUMED);
        check(def.catchall);
        break;
      }
      case "array":
        check(def.element);
        break;
      case "tuple":
        for (const el of def.items)
          check(el);
        check(def.rest);
        break;
      case "record":
      case "map":
        check(def.keyType);
        check(def.valueType);
        break;
      case "set":
        check(def.valueType);
        break;
      case "union":
        for (const el of def.options)
          check(el);
        break;
      case "intersection":
        check(def.left);
        check(def.right);
        break;
      case "optional":
      case "nullable":
      case "default":
      case "prefault":
      case "catch":
      case "readonly":
      case "nonoptional":
      case "promise":
      case "success":
        check(def.innerType);
        break;
      case "pipe":
        check(def.in);
        check(def.out);
        break;
      case "function":
        check(def.input);
        check(def.output);
        break;
      // `$ZodLazy` caches its inner on the def, so a resolved edge is followed exactly
      case "lazy": {
        const inner = def._cachedInner ?? (resolve ? inst._zod.innerType : void 0);
        merge3(inner ? isRecursive(inner, stack, false) : ASSUMED);
        break;
      }
      // a leaf by choice: `parts` are regex fragments, not data positions
      case "template_literal":
      // leaves
      case "string":
      case "number":
      case "int":
      case "boolean":
      case "bigint":
      case "symbol":
      case "undefined":
      case "null":
      case "void":
      case "never":
      case "any":
      case "unknown":
      case "date":
      case "nan":
      case "enum":
      case "literal":
      case "file":
      case "transform":
      case "custom":
        break;
      default: {
        kind;
        for (const key in def) {
          const desc = Object.getOwnPropertyDescriptor(def, key);
          if (!desc || desc.get)
            continue;
          const value = desc.value;
          if (!value || typeof value !== "object")
            continue;
          if (value._zod)
            check(value);
          else if (Array.isArray(value))
            for (const el of value)
              check(el);
        }
      }
    }
    stack.delete(inst);
    return settle(inst, result);
  }
  function settle(inst, answer) {
    if (answer !== ASSUMED)
      recursive.set(inst, answer === PROVEN);
    return answer;
  }
  function bucketFor(state, inst) {
    let bucket = state.buckets.get(inst);
    if (!bucket) {
      bucket = /* @__PURE__ */ new WeakMap();
      state.buckets.set(inst, bucket);
    }
    return bucket;
  }
  var handoff;
  var open = [];
  var memo = {
    alloc(_inst, payload, empty) {
      const bucket = handoff;
      if (!bucket)
        return empty;
      handoff = void 0;
      const entry = { value: empty, issues: null };
      bucket.set(payload.value, entry);
      open.push(entry);
      return empty;
    },
    guard(inst) {
      var _a4;
      (_a4 = inst._zod).deferred ?? (_a4.deferred = []);
      inst._zod.deferred.push(() => {
        const base2 = inst._zod.parse;
        const wrapped = (payload, ctx) => {
          if (ctx.direction !== "backward" && isBackEdge(ctx, payload.value))
            throw new $ZodCyclicError();
          return base2(payload, ctx);
        };
        inst._zod.parse = wrapped;
        if (inst._zod.run === base2)
          inst._zod.run = wrapped;
      });
    },
    attach(inst) {
      var _a4;
      let isRecursiveInst;
      let rechecked = false;
      let lastCtx;
      let lastBucket;
      (_a4 = inst._zod).deferred ?? (_a4.deferred = []);
      inst._zod.deferred.push(() => {
        const base2 = inst._zod.parse;
        const wrapped = (payload, ctx) => {
          if (isRecursiveInst === void 0) {
            const walked = isRecursive(inst, /* @__PURE__ */ new Set(), false);
            if (walked === NONE) {
              inst._zod.parse = base2;
              if (inst._zod.run === wrapped)
                inst._zod.run = base2;
              return base2(payload, ctx);
            }
            if (walked === PROVEN || rechecked)
              isRecursiveInst = true;
            else
              rechecked = true;
          }
          const input = payload.value;
          if (!isRef(input))
            return base2(payload, ctx);
          let state = ctx[STATE];
          if (!state) {
            state = { buckets: /* @__PURE__ */ new WeakMap(), backEdges: void 0 };
            ctx[STATE] = state;
          }
          let bucket;
          if (lastCtx === ctx) {
            bucket = lastBucket;
          } else {
            bucket = bucketFor(state, inst);
            lastCtx = ctx;
            lastBucket = bucket;
          }
          const hit = bucket.get(input);
          if (hit) {
            payload.value = hit.value;
            if (hit.issues) {
              if (hit.issues.length)
                payload.issues.push(...cloneIssues(hit.issues));
            } else {
              payload.memo = true;
              state.backEdges ?? (state.backEdges = /* @__PURE__ */ new WeakSet());
              state.backEdges.add(hit.value);
            }
            return payload;
          }
          handoff = bucket;
          const depth = open.length;
          const result = base2(payload, ctx);
          handoff = void 0;
          const entry = open.length > depth ? open.pop() : void 0;
          if (result instanceof Promise) {
            return result.then((r) => {
              if (entry)
                entry.issues = r.issues.length ? cloneIssues(r.issues) : NO_ISSUES;
              return r;
            });
          }
          if (entry)
            entry.issues = result.issues.length ? cloneIssues(result.issues) : NO_ISSUES;
          return result;
        };
        inst._zod.parse = wrapped;
        if (inst._zod.run === base2)
          inst._zod.run = wrapped;
      });
    }
  };
  function memoizer() {
    return memo;
  }
  function isBackEdge(ctx, value) {
    const backEdges = ctx[STATE]?.backEdges;
    return backEdges !== void 0 && isRef(value) && backEdges.has(value);
  }

  // node_modules/zod/v4/locales/en.js
  var error = () => {
    const Sizable = {
      string: { unit: "characters", verb: "to have" },
      file: { unit: "bytes", verb: "to have" },
      array: { unit: "items", verb: "to have" },
      set: { unit: "items", verb: "to have" },
      map: { unit: "entries", verb: "to have" }
    };
    function getSizing(origin2) {
      return Sizable[origin2] ?? null;
    }
    const FormatDictionary = {
      regex: "input",
      email: "email address",
      url: "URL",
      emoji: "emoji",
      uuid: "UUID",
      uuidv4: "UUIDv4",
      uuidv6: "UUIDv6",
      nanoid: "nanoid",
      guid: "GUID",
      cuid: "cuid",
      cuid2: "cuid2",
      ulid: "ULID",
      xid: "XID",
      ksuid: "KSUID",
      datetime: "ISO datetime",
      date: "ISO date",
      time: "ISO time",
      duration: "ISO duration",
      ipv4: "IPv4 address",
      ipv6: "IPv6 address",
      mac: "MAC address",
      cidrv4: "IPv4 range",
      cidrv6: "IPv6 range",
      base64: "base64-encoded string",
      base64url: "base64url-encoded string",
      json_string: "JSON string",
      e164: "E.164 number",
      currency_code: "currency code",
      credit_card: "credit card number",
      iban: "IBAN",
      jwt: "JWT",
      template_literal: "input"
    };
    const TypeDictionary = {
      // Compatibility: "nan" -> "NaN" for display
      nan: "NaN"
      // All other type names omitted - they fall back to raw values via ?? operator
    };
    function getTypeName(type2, input) {
      if (type2 === "number" && typeof input === "number" && !Number.isFinite(input)) {
        return String(input);
      }
      return TypeDictionary[type2] ?? type2;
    }
    return (issue2) => {
      switch (issue2.code) {
        case "invalid_type": {
          const expected = getTypeName(issue2.expected);
          const receivedType = parsedType(issue2.input);
          const received = getTypeName(receivedType, issue2.input);
          return `Invalid input: expected ${expected}, received ${received}`;
        }
        case "invalid_value":
          if (issue2.values.length === 1)
            return `Invalid input: expected ${stringifyPrimitive(issue2.values[0])}`;
          return `Invalid option: expected one of ${joinValues(issue2.values, "|")}`;
        case "too_big": {
          const adj = issue2.exact ? "exactly " : issue2.inclusive ? "<=" : "<";
          const sizing = getSizing(issue2.origin);
          if (sizing)
            return `Too big: expected ${issue2.origin ?? "value"} to have ${adj}${issue2.maximum.toString()} ${sizing.unit ?? "elements"}`;
          return `Too big: expected ${issue2.origin ?? "value"} to be ${adj}${issue2.maximum.toString()}`;
        }
        case "too_small": {
          const adj = issue2.exact ? "exactly " : issue2.inclusive ? ">=" : ">";
          const sizing = getSizing(issue2.origin);
          if (sizing) {
            return `Too small: expected ${issue2.origin} to have ${adj}${issue2.minimum.toString()} ${sizing.unit}`;
          }
          return `Too small: expected ${issue2.origin} to be ${adj}${issue2.minimum.toString()}`;
        }
        case "invalid_format": {
          const _issue = issue2;
          if (_issue.format === "starts_with") {
            return `Invalid string: must start with "${_issue.prefix}"`;
          }
          if (_issue.format === "ends_with")
            return `Invalid string: must end with "${_issue.suffix}"`;
          if (_issue.format === "includes")
            return `Invalid string: must include "${_issue.includes}"`;
          if (_issue.format === "regex")
            return `Invalid string: must match pattern ${_issue.pattern}`;
          return `Invalid ${FormatDictionary[_issue.format] ?? issue2.format}`;
        }
        case "not_multiple_of":
          return `Invalid number: must be a multiple of ${issue2.divisor}`;
        case "unrecognized_keys":
          return `Unrecognized key${issue2.keys.length > 1 ? "s" : ""}: ${joinValues(issue2.keys, ", ")}`;
        case "invalid_key":
          return `Invalid key in ${issue2.origin}`;
        case "invalid_union":
          if (issue2.options && Array.isArray(issue2.options) && issue2.options.length > 0) {
            const opts = issue2.options.map((o) => `'${o}'`).join(" | ");
            return `Invalid discriminator value. Expected ${opts}`;
          }
          if (issue2.inclusive === false) {
            return "Invalid input: more than one option matched";
          }
          return "Invalid input";
        case "invalid_element":
          return `Invalid value in ${issue2.origin}`;
        default:
          return `Invalid input`;
      }
    };
  };
  function en_default() {
    return {
      localeError: error()
    };
  }

  // node_modules/zod/v4/core/registries.js
  var _a2;
  var $ZodRegistry = class {
    constructor() {
      this._map = /* @__PURE__ */ new WeakMap();
      this._idmap = /* @__PURE__ */ new Map();
    }
    add(schema, ..._meta) {
      const meta2 = _meta[0];
      this._map.set(schema, meta2);
      if (meta2 && typeof meta2 === "object" && "id" in meta2) {
        this._idmap.set(meta2.id, schema);
      }
      return this;
    }
    clear() {
      this._map = /* @__PURE__ */ new WeakMap();
      this._idmap = /* @__PURE__ */ new Map();
      return this;
    }
    remove(schema) {
      const meta2 = this._map.get(schema);
      if (meta2 && typeof meta2 === "object" && "id" in meta2) {
        this._idmap.delete(meta2.id);
      }
      this._map.delete(schema);
      return this;
    }
    get(schema) {
      const p = schema._zod.parent;
      if (p) {
        const pm = { ...this.get(p) ?? {} };
        delete pm.id;
        const f = { ...pm, ...this._map.get(schema) };
        return Object.keys(f).length ? f : void 0;
      }
      return this._map.get(schema);
    }
    has(schema) {
      return this._map.has(schema);
    }
  };
  function registry() {
    return new $ZodRegistry();
  }
  (_a2 = globalThis).__zod_globalRegistry ?? (_a2.__zod_globalRegistry = registry());
  var globalRegistry = globalThis.__zod_globalRegistry;

  // node_modules/zod/v4/core/api.js
  function snapshotChecks(def) {
    if (def.checks)
      def.checks = [...def.checks];
    return def;
  }
  // @__NO_SIDE_EFFECTS__
  function _string(Class2, params) {
    return new Class2(snapshotChecks({ type: "string", ...normalizeParams(params) }));
  }
  // @__NO_SIDE_EFFECTS__
  function _email(Class2, params) {
    return new Class2({
      type: "string",
      format: "email",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _guid(Class2, params) {
    return new Class2({
      type: "string",
      format: "guid",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _uuid(Class2, params) {
    return new Class2({
      type: "string",
      format: "uuid",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _uuidv4(Class2, params) {
    return new Class2({
      type: "string",
      format: "uuid",
      check: "string_format",
      abort: false,
      version: "v4",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _uuidv6(Class2, params) {
    return new Class2({
      type: "string",
      format: "uuid",
      check: "string_format",
      abort: false,
      version: "v6",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _uuidv7(Class2, params) {
    return new Class2({
      type: "string",
      format: "uuid",
      check: "string_format",
      abort: false,
      version: "v7",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _url(Class2, params) {
    return new Class2({
      type: "string",
      format: "url",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _emoji2(Class2, params) {
    return new Class2({
      type: "string",
      format: "emoji",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _nanoid(Class2, params) {
    return new Class2({
      type: "string",
      format: "nanoid",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _cuid(Class2, params) {
    return new Class2({
      type: "string",
      format: "cuid",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _cuid2(Class2, params) {
    return new Class2({
      type: "string",
      format: "cuid2",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _ulid(Class2, params) {
    return new Class2({
      type: "string",
      format: "ulid",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _xid(Class2, params) {
    return new Class2({
      type: "string",
      format: "xid",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _ksuid(Class2, params) {
    return new Class2({
      type: "string",
      format: "ksuid",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _ipv4(Class2, params) {
    return new Class2({
      type: "string",
      format: "ipv4",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _ipv6(Class2, params) {
    return new Class2({
      type: "string",
      format: "ipv6",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _cidrv4(Class2, params) {
    return new Class2({
      type: "string",
      format: "cidrv4",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _cidrv6(Class2, params) {
    return new Class2({
      type: "string",
      format: "cidrv6",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _base64(Class2, params) {
    return new Class2({
      type: "string",
      format: "base64",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _base64url(Class2, params) {
    return new Class2({
      type: "string",
      format: "base64url",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _e164(Class2, params) {
    return new Class2({
      type: "string",
      format: "e164",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _jwt(Class2, params) {
    return new Class2({
      type: "string",
      format: "jwt",
      check: "string_format",
      abort: false,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _isoDateTime(Class2, params) {
    return new Class2({
      type: "string",
      format: "datetime",
      check: "string_format",
      offset: false,
      local: false,
      precision: null,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _isoDate(Class2, params) {
    return new Class2({
      type: "string",
      format: "date",
      check: "string_format",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _isoTime(Class2, params) {
    return new Class2({
      type: "string",
      format: "time",
      check: "string_format",
      precision: null,
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _isoDuration(Class2, params) {
    return new Class2({
      type: "string",
      format: "duration",
      check: "string_format",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _number(Class2, params) {
    return new Class2(snapshotChecks({ type: "number", checks: [], ...normalizeParams(params) }));
  }
  // @__NO_SIDE_EFFECTS__
  function _int(Class2, params) {
    return new Class2({
      type: "number",
      check: "number_format",
      abort: false,
      format: "safeint",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _boolean(Class2, params) {
    return new Class2({
      type: "boolean",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _unknown(Class2) {
    return new Class2({
      type: "unknown"
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _never(Class2, params) {
    return new Class2({
      type: "never",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _lt(value, params) {
    return new $ZodCheckLessThan({
      check: "less_than",
      ...normalizeParams(params),
      value,
      inclusive: false
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _lte(value, params) {
    return new $ZodCheckLessThan({
      check: "less_than",
      ...normalizeParams(params),
      value,
      inclusive: true
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _gt(value, params) {
    return new $ZodCheckGreaterThan({
      check: "greater_than",
      ...normalizeParams(params),
      value,
      inclusive: false
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _gte(value, params) {
    return new $ZodCheckGreaterThan({
      check: "greater_than",
      ...normalizeParams(params),
      value,
      inclusive: true
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _multipleOf(value, params) {
    return new $ZodCheckMultipleOf({
      check: "multiple_of",
      ...normalizeParams(params),
      value
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _maxLength(maximum, params) {
    const ch = new $ZodCheckMaxLength({
      check: "max_length",
      ...normalizeParams(params),
      maximum
    });
    return ch;
  }
  // @__NO_SIDE_EFFECTS__
  function _minLength(minimum, params) {
    return new $ZodCheckMinLength({
      check: "min_length",
      ...normalizeParams(params),
      minimum
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _length(length, params) {
    return new $ZodCheckLengthEquals({
      check: "length_equals",
      ...normalizeParams(params),
      length
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _regex(pattern, params) {
    return new $ZodCheckRegex({
      check: "string_format",
      format: "regex",
      ...normalizeParams(params),
      pattern
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _lowercase(params) {
    return new $ZodCheckLowerCase({
      check: "string_format",
      format: "lowercase",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _uppercase(params) {
    return new $ZodCheckUpperCase({
      check: "string_format",
      format: "uppercase",
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _includes(includes, params) {
    return new $ZodCheckIncludes({
      check: "string_format",
      format: "includes",
      ...normalizeParams(params),
      includes
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _startsWith(prefix, params) {
    return new $ZodCheckStartsWith({
      check: "string_format",
      format: "starts_with",
      ...normalizeParams(params),
      prefix
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _endsWith(suffix, params) {
    return new $ZodCheckEndsWith({
      check: "string_format",
      format: "ends_with",
      ...normalizeParams(params),
      suffix
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _overwrite(tx) {
    return new $ZodCheckOverwrite({
      check: "overwrite",
      tx
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _normalize(form2) {
    return /* @__PURE__ */ _overwrite((input) => input.normalize(form2));
  }
  // @__NO_SIDE_EFFECTS__
  function _trim() {
    return /* @__PURE__ */ _overwrite((input) => input.trim());
  }
  // @__NO_SIDE_EFFECTS__
  function _toLowerCase() {
    return /* @__PURE__ */ _overwrite((input) => input.toLowerCase());
  }
  // @__NO_SIDE_EFFECTS__
  function _toUpperCase() {
    return /* @__PURE__ */ _overwrite((input) => input.toUpperCase());
  }
  // @__NO_SIDE_EFFECTS__
  function _slugify() {
    return /* @__PURE__ */ _overwrite((input) => slugify(input));
  }
  // @__NO_SIDE_EFFECTS__
  function _array(Class2, element, params) {
    return new Class2({
      type: "array",
      element,
      // get element() {
      //   return element;
      // },
      ...normalizeParams(params)
    });
  }
  // @__NO_SIDE_EFFECTS__
  function _refine(Class2, fn, _params) {
    const schema = new Class2({
      type: "custom",
      check: "custom",
      fn,
      ...normalizeParams(_params)
    });
    return schema;
  }
  // @__NO_SIDE_EFFECTS__
  function _superRefine(fn, params) {
    const ch = /* @__PURE__ */ _check((payload) => {
      payload.addIssue = (issue2) => {
        if (typeof issue2 === "string") {
          payload.issues.push(issue(issue2, payload.value, ch._zod.def));
        } else {
          const _issue = issue2;
          if (_issue.fatal)
            _issue.continue = false;
          _issue.code ?? (_issue.code = "custom");
          if (!("input" in _issue))
            _issue.input = payload.value;
          _issue.inst ?? (_issue.inst = ch);
          _issue.continue ?? (_issue.continue = !ch._zod.def.abort);
          payload.issues.push(issue(_issue));
        }
      };
      return fn(payload.value, payload);
    }, params);
    return ch;
  }
  // @__NO_SIDE_EFFECTS__
  function _check(fn, params) {
    const ch = new $ZodCheck({
      check: "custom",
      ...normalizeParams(params)
    });
    ch._zod.check = fn;
    return ch;
  }

  // node_modules/zod/v4/core/to-json-schema.js
  function assignProps(target, ...sources2) {
    for (const source of sources2) {
      for (const key of Reflect.ownKeys(source)) {
        if (Object.prototype.propertyIsEnumerable.call(source, key)) {
          assignProp(target, key, source[key]);
        }
      }
    }
    return target;
  }
  function initializeContext(params) {
    let target = params?.target ?? "draft-2020-12";
    if (target === "draft-4")
      target = "draft-04";
    if (target === "draft-7")
      target = "draft-07";
    return {
      processors: params.processors ?? {},
      metadataRegistry: params?.metadata ?? globalRegistry,
      target,
      unrepresentable: params?.unrepresentable ?? "throw",
      override: params?.override ?? (() => {
      }),
      io: params?.io ?? "output",
      counter: 0,
      seen: /* @__PURE__ */ new Map(),
      sharedDefsExtractedFor: void 0,
      sharedEmitDoneFor: void 0,
      cycles: params?.cycles ?? "ref",
      reused: params?.reused ?? "inline",
      intersections: [],
      deferred: [],
      external: params?.external ?? void 0
    };
  }
  function handleUnrepresentable(schema, ctx, json, params, message) {
    const result = typeof ctx.unrepresentable === "function" ? ctx.unrepresentable({ zodSchema: schema, path: params.path, message }) : ctx.unrepresentable;
    if (result === "any")
      return false;
    if (result === void 0 || result === "throw")
      throw new Error(message);
    Object.assign(json, result);
    return true;
  }
  function processSchema(schema, ctx, _params = { path: [], schemaPath: [] }) {
    var _a4;
    const def = schema._zod.def;
    const seen = ctx.seen.get(schema);
    if (seen) {
      seen.count++;
      const isCycle = _params.schemaPath.includes(schema);
      if (isCycle) {
        seen.cycle = _params.path;
      }
      return seen.schema;
    }
    const result = { schema: {}, count: 1, cycle: void 0, path: _params.path };
    ctx.seen.set(schema, result);
    ctx.sharedDefsExtractedFor = void 0;
    ctx.sharedEmitDoneFor = void 0;
    const overrideSchema = schema._zod.toJSONSchema?.();
    if (overrideSchema) {
      result.schema = overrideSchema;
    } else {
      const params = {
        ..._params,
        schemaPath: [..._params.schemaPath, schema],
        path: _params.path
      };
      if (schema._zod.processJSONSchema) {
        schema._zod.processJSONSchema(ctx, result.schema, params);
      } else {
        const _json = result.schema;
        const processor = ctx.processors[def.type];
        if (!processor) {
          throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
        }
        processor(schema, ctx, _json, params);
      }
      const parent = schema._zod.parent;
      if (parent) {
        if (!result.ref)
          result.ref = parent;
        processSchema(parent, ctx, params);
        ctx.seen.get(parent).isParent = true;
      }
    }
    const meta2 = ctx.metadataRegistry.get(schema);
    if (meta2)
      assignProps(result.schema, meta2);
    if (ctx.io === "input" && isTransforming(schema)) {
      delete result.schema.examples;
      delete result.schema.default;
    }
    if (ctx.io === "input" && "_prefault" in result.schema)
      (_a4 = result.schema).default ?? (_a4.default = result.schema._prefault);
    delete result.schema._prefault;
    const _result = ctx.seen.get(schema);
    return _result.schema;
  }
  function encodeJSONPointerSegment(segment) {
    return segment.replace(/~/g, "~0").replace(/\//g, "~1");
  }
  function extractDefs(ctx, schema) {
    const root = ctx.seen.get(schema);
    if (!root)
      throw new Error("Unprocessed schema. This is a bug in Zod.");
    if (ctx.external && ctx.sharedDefsExtractedFor === ctx.external)
      return;
    const idToSchema = /* @__PURE__ */ new Map();
    for (const entry of ctx.seen.entries()) {
      const id2 = ctx.metadataRegistry.get(entry[0])?.id;
      if (id2) {
        const existing = idToSchema.get(id2);
        if (existing && existing !== entry[0]) {
          throw new Error(`Duplicate schema id "${id2}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
        }
        idToSchema.set(id2, entry[0]);
      }
    }
    const makeURI = (entry) => {
      const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
      if (ctx.external) {
        const externalId = ctx.external.registry.get(entry[0])?.id;
        const uriGenerator = ctx.external.uri ?? ((id3) => id3);
        if (externalId) {
          return { ref: uriGenerator(externalId) };
        }
        const id2 = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
        entry[1].defId = id2;
        return { defId: id2, ref: `${uriGenerator("__shared")}#/${defsSegment}/${encodeJSONPointerSegment(id2)}` };
      }
      const uriPrefix = `#`;
      const defUriPrefix = `${uriPrefix}/${defsSegment}/`;
      if (entry[1] === root && !entry[1].schema.id) {
        return { ref: uriPrefix };
      }
      const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
      return { defId, ref: defUriPrefix + encodeJSONPointerSegment(defId) };
    };
    const extractToDef = (entry) => {
      if (entry[1].schema.$ref) {
        return;
      }
      const seen = entry[1];
      const { ref, defId } = makeURI(entry);
      seen.def = { ...seen.schema };
      if (defId)
        seen.defId = defId;
      const schema2 = seen.schema;
      for (const key in schema2) {
        delete schema2[key];
      }
      schema2.$ref = ref;
    };
    if (ctx.cycles === "throw") {
      for (const entry of ctx.seen.entries()) {
        const seen = entry[1];
        if (seen.cycle) {
          throw new Error(`Cycle detected: #/${seen.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
        }
      }
    }
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (schema === entry[0]) {
        extractToDef(entry);
        continue;
      }
      if (ctx.external) {
        const ext = ctx.external.registry.get(entry[0])?.id;
        if (schema !== entry[0] && ext) {
          extractToDef(entry);
          continue;
        }
      }
      const id2 = ctx.metadataRegistry.get(entry[0])?.id;
      if (id2) {
        extractToDef(entry);
        continue;
      }
      if (seen.cycle) {
        extractToDef(entry);
        continue;
      }
      if (seen.count > 1) {
        if (ctx.reused === "ref") {
          extractToDef(entry);
        }
      }
    }
    if (ctx.external)
      ctx.sharedDefsExtractedFor = ctx.external;
  }
  function compactTypeUnion(schema) {
    const options3 = schema.anyOf;
    if (!Array.isArray(options3) || options3.length === 0 || schema.type !== void 0)
      return;
    const types = [];
    for (const option of options3) {
      if (!option || typeof option !== "object")
        return;
      compactTypeUnion(option);
      const keys2 = Object.keys(option);
      if (keys2.length !== 1 || keys2[0] !== "type")
        return;
      const type2 = option.type;
      for (const member of Array.isArray(type2) ? type2 : [type2]) {
        if (typeof member !== "string")
          return;
        if (!types.includes(member))
          types.push(member);
      }
    }
    delete schema.anyOf;
    schema.type = types.length === 1 ? types[0] : types;
  }
  var FOLDABLE_KEYS = /* @__PURE__ */ new Set(["type", "properties", "required", "additionalProperties"]);
  var UNION_KEYS = ["oneOf", "anyOf"];
  function undeclaredConstraint(member) {
    const extra = member.additionalProperties;
    if (extra === void 0 || extra === false || typeof extra !== "object" || extra === null)
      return null;
    return Object.keys(extra).length ? extra : null;
  }
  function foldObjects(members2) {
    const objects = [];
    for (const member of members2) {
      if (typeof member !== "object" || member.type !== "object")
        return null;
      for (const key in member) {
        if (!FOLDABLE_KEYS.has(key))
          return null;
      }
      objects.push(member);
    }
    const properties = {};
    const required2 = /* @__PURE__ */ new Set();
    for (const object2 of objects) {
      for (const key in object2.properties) {
        if (Object.prototype.hasOwnProperty.call(properties, key))
          continue;
        const parts = [];
        for (const other of objects) {
          const part = other.properties?.[key] ?? undeclaredConstraint(other);
          if (part === null || part === void 0)
            continue;
          if (!parts.some((seen) => JSON.stringify(seen) === JSON.stringify(part)))
            parts.push(part);
        }
        const merged = parts.length === 1 ? parts[0] : foldObjects(parts) ?? { allOf: parts };
        assignProp(properties, key, merged);
      }
      for (const key of object2.required ?? [])
        required2.add(key);
    }
    const folded = { type: "object", properties };
    if (required2.size)
      folded.required = [...required2];
    if (objects.every((object2) => object2.additionalProperties === false)) {
      folded.additionalProperties = false;
    } else {
      const constraints = [];
      for (const object2 of objects) {
        const constraint = undeclaredConstraint(object2);
        if (constraint && !constraints.some((seen) => JSON.stringify(seen) === JSON.stringify(constraint)))
          constraints.push(constraint);
      }
      if (constraints.length === 1)
        folded.additionalProperties = constraints[0];
      else if (constraints.length > 1)
        folded.additionalProperties = { allOf: constraints };
    }
    return folded;
  }
  function foldIntersection(json) {
    const allOf = json.allOf;
    if (!Array.isArray(allOf) || allOf.length < 2)
      return;
    for (const key of FOLDABLE_KEYS)
      if (key in json)
        return;
    const unions = allOf.filter((m) => UNION_KEYS.some((k) => Array.isArray(m[k])));
    let folded = null;
    if (!unions.length) {
      folded = foldObjects(allOf);
    } else {
      const union2 = unions[0];
      const keyword = UNION_KEYS.find((k) => Array.isArray(union2[k]));
      if (Object.keys(union2).length !== 1)
        return;
      const rest = allOf.filter((m) => m !== union2);
      const branches = union2[keyword].map((branch) => foldObjects([...rest, branch]));
      if (branches.some((b) => !b))
        return;
      folded = { [keyword]: branches };
    }
    if (!folded)
      return;
    delete json.allOf;
    assignProps(json, folded);
  }
  function finalize(ctx, schema) {
    const root = ctx.seen.get(schema);
    if (!root)
      throw new Error("Unprocessed schema. This is a bug in Zod.");
    const flattenRef = (zodSchema) => {
      const seen = ctx.seen.get(zodSchema);
      if (seen.ref === null)
        return;
      const schema2 = seen.def ?? seen.schema;
      const _cached = { ...schema2 };
      const ref = seen.ref;
      seen.ref = null;
      if (ref) {
        flattenRef(ref);
        const refSeen = ctx.seen.get(ref);
        const refSchema = refSeen.schema;
        if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
          schema2.allOf = schema2.allOf ?? [];
          schema2.allOf.push(refSchema);
        } else {
          assignProps(schema2, refSchema);
        }
        assignProps(schema2, _cached);
        const isParentRef = zodSchema._zod.parent === ref;
        if (isParentRef) {
          for (const key in schema2) {
            if (key === "$ref" || key === "allOf")
              continue;
            if (!(key in _cached)) {
              delete schema2[key];
            }
          }
        }
        if (refSchema.$ref && refSeen.def) {
          for (const key in schema2) {
            if (key === "$ref" || key === "allOf")
              continue;
            if (key in refSeen.def && JSON.stringify(schema2[key]) === JSON.stringify(refSeen.def[key])) {
              delete schema2[key];
            }
          }
        }
      }
      const parent = zodSchema._zod.parent;
      if (parent && parent !== ref) {
        flattenRef(parent);
        const parentSeen = ctx.seen.get(parent);
        if (parentSeen?.schema.$ref) {
          schema2.$ref = parentSeen.schema.$ref;
          if (parentSeen.def) {
            for (const key in schema2) {
              if (key === "$ref" || key === "allOf")
                continue;
              if (key in parentSeen.def && JSON.stringify(schema2[key]) === JSON.stringify(parentSeen.def[key])) {
                delete schema2[key];
              }
            }
          }
        }
      }
      ctx.override({
        zodSchema,
        jsonSchema: schema2,
        path: seen.path ?? []
      });
    };
    if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
      for (const entry of [...ctx.seen.entries()].reverse()) {
        flattenRef(entry[0]);
      }
      if (ctx.target !== "openapi-3.0") {
        for (const entry of ctx.seen.entries()) {
          compactTypeUnion(entry[1].def ?? entry[1].schema);
        }
      }
      for (const rewrite of ctx.deferred)
        rewrite();
      if (ctx.intersections.length) {
        const carriers = /* @__PURE__ */ new Map();
        for (const seen of ctx.seen.values()) {
          for (const json of [seen.schema, seen.def]) {
            const allOf = json?.allOf;
            if (!Array.isArray(allOf))
              continue;
            const existing = carriers.get(allOf);
            if (existing)
              existing.push(json);
            else
              carriers.set(allOf, [json]);
          }
        }
        for (const allOf of ctx.intersections) {
          for (const json of carriers.get(allOf) ?? [])
            foldIntersection(json);
        }
      }
    }
    const result = {};
    if (ctx.target === "draft-2020-12") {
      result.$schema = "https://json-schema.org/draft/2020-12/schema";
    } else if (ctx.target === "draft-07") {
      result.$schema = "http://json-schema.org/draft-07/schema#";
    } else if (ctx.target === "draft-04") {
      result.$schema = "http://json-schema.org/draft-04/schema#";
    } else if (ctx.target === "openapi-3.0") {
    } else {
    }
    if (ctx.external?.uri) {
      const id2 = ctx.external.registry.get(schema)?.id;
      if (!id2)
        throw new Error("Schema is missing an `id` property");
      result.$id = ctx.external.uri(id2);
    }
    assignProps(result, root.defId ? root.schema : root.def ?? root.schema);
    const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
    if (rootMetaId !== void 0 && result.id === rootMetaId)
      delete result.id;
    const defs = ctx.external?.defs ?? {};
    if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
      for (const entry of ctx.seen.entries()) {
        const seen = entry[1];
        if (seen.def && seen.defId) {
          if (seen.def.id === seen.defId)
            delete seen.def.id;
          assignProp(defs, seen.defId, seen.def);
        }
      }
    }
    if (ctx.external)
      ctx.sharedEmitDoneFor = ctx.external;
    if (ctx.external) {
    } else {
      if (Object.keys(defs).length > 0) {
        if (ctx.target === "draft-2020-12") {
          result.$defs = defs;
        } else {
          result.definitions = defs;
        }
      }
    }
    try {
      const finalized = JSON.parse(JSON.stringify(result));
      Object.defineProperty(finalized, "~standard", {
        value: {
          ...schema["~standard"],
          jsonSchema: {
            input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
            output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
          }
        },
        enumerable: false,
        writable: false
      });
      return finalized;
    } catch (_err) {
      throw new Error("Error converting schema to JSON.");
    }
  }
  function isTransforming(_schema, _ctx) {
    const ctx = _ctx ?? { seen: /* @__PURE__ */ new Set() };
    if (ctx.seen.has(_schema))
      return false;
    ctx.seen.add(_schema);
    const def = _schema._zod.def;
    if (def.type === "transform")
      return true;
    if (def.type === "array")
      return isTransforming(def.element, ctx);
    if (def.type === "set")
      return isTransforming(def.valueType, ctx);
    if (def.type === "lazy")
      return isTransforming(def.getter(), ctx);
    if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault" || def.type === "catch") {
      return isTransforming(def.innerType, ctx);
    }
    if (def.type === "intersection") {
      return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
    }
    if (def.type === "record" || def.type === "map") {
      return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
    }
    if (def.type === "pipe") {
      if (_schema._zod.traits.has("$ZodCodec"))
        return true;
      return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
    }
    if (def.type === "object") {
      for (const key in def.shape) {
        if (isTransforming(def.shape[key], ctx))
          return true;
      }
      return false;
    }
    if (def.type === "union") {
      for (const option of def.options) {
        if (isTransforming(option, ctx))
          return true;
      }
      return false;
    }
    if (def.type === "tuple") {
      for (const item of def.items) {
        if (isTransforming(item, ctx))
          return true;
      }
      if (def.rest && isTransforming(def.rest, ctx))
        return true;
      return false;
    }
    return false;
  }
  var createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
    const ctx = initializeContext({ ...params, processors });
    processSchema(schema, ctx);
    extractDefs(ctx, schema);
    return finalize(ctx, schema);
  };
  var createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
    const { libraryOptions, target } = params ?? {};
    const ctx = initializeContext({ ...libraryOptions ?? {}, target, io, processors });
    processSchema(schema, ctx);
    extractDefs(ctx, schema);
    return finalize(ctx, schema);
  };

  // node_modules/zod/v4/core/json-schema-processors.js
  var narrowMin = (agg, key, value) => {
    if (agg[key] === void 0 || value > agg[key])
      agg[key] = value;
  };
  var narrowMax = (agg, key, value) => {
    if (agg[key] === void 0 || value < agg[key])
      agg[key] = value;
  };
  var narrowBoth = (agg, value) => {
    narrowMin(agg, "minimum", value);
    narrowMax(agg, "maximum", value);
  };
  var addDivisor = (agg, value) => {
    agg.multipleOf ?? (agg.multipleOf = []);
    if (!agg.multipleOf.includes(value))
      agg.multipleOf.push(value);
  };
  var addPattern = (agg, pattern) => {
    agg.patterns ?? (agg.patterns = /* @__PURE__ */ new Set());
    agg.patterns.add(pattern);
  };
  var intersectMime = (agg, mime) => {
    agg.mime = agg.mime ? agg.mime.filter((m) => mime.includes(m)) : [...mime];
  };
  var setFormat = (agg, format) => {
    agg.format = format;
    if (format.includes("int"))
      agg.isInt = true;
  };
  var minContributor = (agg, def) => narrowMin(agg, "minimum", def.minimum);
  var maxContributor = (agg, def) => narrowMax(agg, "maximum", def.maximum);
  var formatContributor = (ranges) => (agg, def) => {
    setFormat(agg, def.format);
    const [minimum, maximum] = ranges[def.format];
    narrowMin(agg, "minimum", minimum);
    narrowMax(agg, "maximum", maximum);
  };
  var contributors = {
    greater_than: (agg, def) => narrowMin(agg, def.inclusive ? "minimum" : "exclusiveMinimum", def.value),
    less_than: (agg, def) => narrowMax(agg, def.inclusive ? "maximum" : "exclusiveMaximum", def.value),
    multiple_of: (agg, def) => addDivisor(agg, def.value),
    number_format: formatContributor(NUMBER_FORMAT_RANGES),
    bigint_format: formatContributor(BIGINT_FORMAT_RANGES),
    min_length: minContributor,
    max_length: maxContributor,
    length_equals: (agg, def) => narrowBoth(agg, def.length),
    min_size: minContributor,
    max_size: maxContributor,
    size_equals: (agg, def) => narrowBoth(agg, def.size),
    string_format: (agg, def) => {
      setFormat(agg, def.format);
      if (def.pattern)
        addPattern(agg, def.pattern);
      if (def.format === "base64" || def.format === "base64url")
        agg.contentEncoding = def.format;
      if (def.local || def.precision === -1)
        agg.laxFormat = true;
    },
    mime_type: (agg, def) => intersectMime(agg, def.mime)
  };
  function aggregateChecks(schema) {
    const agg = {};
    const def = schema._zod.def;
    const list2 = schema._zod.traits.has("$ZodCheck") ? [schema, ...def.checks ?? []] : def.checks ?? [];
    for (const ch of list2)
      contributors[ch._zod.def.check]?.(agg, ch._zod.def);
    const bag = schema._zod.bag;
    if (bag.minimum !== void 0)
      narrowMin(agg, "minimum", bag.minimum);
    if (bag.exclusiveMinimum !== void 0)
      narrowMin(agg, "exclusiveMinimum", bag.exclusiveMinimum);
    if (bag.maximum !== void 0)
      narrowMax(agg, "maximum", bag.maximum);
    if (bag.exclusiveMaximum !== void 0)
      narrowMax(agg, "exclusiveMaximum", bag.exclusiveMaximum);
    if (bag.multipleOf !== void 0)
      addDivisor(agg, bag.multipleOf);
    if (bag.format !== void 0) {
      agg.format ?? (agg.format = bag.format);
      if (bag.format.includes("int"))
        agg.isInt = true;
    }
    if (bag.mime)
      intersectMime(agg, bag.mime);
    for (const pattern of bag.patterns ?? [])
      addPattern(agg, pattern);
    return agg;
  }
  var formatMap = {
    guid: "uuid",
    url: "uri",
    datetime: "date-time",
    json_string: "json-string",
    regex: ""
    // do not set
  };
  var exactPatterns = /* @__PURE__ */ new Map([
    [base64Charset, base64],
    [base64urlCharset, base64url]
  ]);
  var exactPattern = (p) => exactPatterns.get(p) ?? p;
  var stringProcessor = (schema, ctx, _json, _params) => {
    const json = _json;
    json.type = "string";
    const { minimum, maximum, format, patterns, contentEncoding, laxFormat } = aggregateChecks(schema);
    if (typeof minimum === "number")
      json.minLength = minimum;
    if (typeof maximum === "number")
      json.maxLength = maximum;
    if (format) {
      json.format = formatMap[format] ?? format;
      if (json.format === "")
        delete json.format;
      if (format === "time" || laxFormat) {
        delete json.format;
      }
    }
    if (contentEncoding)
      json.contentEncoding = contentEncoding;
    if (patterns && patterns.size > 0) {
      const patternList = [...patterns].map(exactPattern);
      if (patternList.length === 1)
        json.pattern = patternList[0].source;
      else if (patternList.length > 1) {
        json.allOf = [
          ...patternList.map((regex) => ({
            ...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
            pattern: regex.source
          }))
        ];
      }
    }
  };
  var numberProcessor = (schema, ctx, _json, params) => {
    const json = _json;
    const { minimum, maximum, multipleOf, exclusiveMaximum, exclusiveMinimum, isInt } = aggregateChecks(schema);
    json.type = isInt ? "integer" : "number";
    const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
    const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
    const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
    if (exMin) {
      if (legacy) {
        json.minimum = exclusiveMinimum;
        json.exclusiveMinimum = true;
      } else {
        json.exclusiveMinimum = exclusiveMinimum;
      }
    } else if (typeof minimum === "number") {
      json.minimum = minimum;
    }
    if (exMax) {
      if (legacy) {
        json.maximum = exclusiveMaximum;
        json.exclusiveMaximum = true;
      } else {
        json.exclusiveMaximum = exclusiveMaximum;
      }
    } else if (typeof maximum === "number") {
      json.maximum = maximum;
    }
    if (multipleOf) {
      const divisors = /* @__PURE__ */ new Set();
      for (const divisor of multipleOf) {
        if (Number.isFinite(divisor) && divisor !== 0)
          divisors.add(Math.abs(divisor));
        else
          handleUnrepresentable(schema, ctx, json, params, `A multipleOf divisor of ${divisor} cannot be represented in JSON Schema`);
      }
      const [first, ...rest] = divisors;
      if (first !== void 0)
        json.multipleOf = first;
      if (rest.length)
        json.allOf = [...json.allOf ?? [], ...rest.map((m) => ({ multipleOf: m }))];
    }
  };
  var booleanProcessor = (_schema, _ctx, json, _params) => {
    json.type = "boolean";
  };
  var neverProcessor = (_schema, _ctx, json, _params) => {
    json.not = {};
  };
  var unknownProcessor = (_schema, _ctx, _json, _params) => {
  };
  var enumProcessor = (schema, _ctx, json, _params) => {
    const def = schema._zod.def;
    const values = getEnumValues(def.entries);
    if (values.length === 0) {
      json.not = {};
      return;
    }
    if (values.every((v) => typeof v === "number"))
      json.type = "number";
    if (values.every((v) => typeof v === "string"))
      json.type = "string";
    json.enum = values;
  };
  var customProcessor = (schema, ctx, json, params) => {
    handleUnrepresentable(schema, ctx, json, params, "Custom types cannot be represented in JSON Schema");
  };
  var transformProcessor = (schema, ctx, json, params) => {
    handleUnrepresentable(schema, ctx, json, params, "Transforms cannot be represented in JSON Schema");
  };
  var arrayProcessor = (schema, ctx, _json, params) => {
    const json = _json;
    const def = schema._zod.def;
    const { minimum, maximum } = aggregateChecks(schema);
    if (typeof minimum === "number")
      json.minItems = minimum;
    if (typeof maximum === "number")
      json.maxItems = maximum;
    json.type = "array";
    json.items = processSchema(def.element, ctx, {
      ...params,
      path: [...params.path, "items"]
    });
  };
  function inputOptin(schema) {
    const def = schema._zod.def;
    if (def.type === "pipe" && def.in._zod.traits.has("$ZodTransform")) {
      return inputOptin(def.out);
    }
    if (def.type === "catch") {
      return inputOptin(def.innerType);
    }
    return schema._zod.optin;
  }
  var objectProcessor = (schema, ctx, _json, params) => {
    const json = _json;
    const def = schema._zod.def;
    const shape = def.shape;
    const symbolKeys = Object.getOwnPropertySymbols(shape);
    if (symbolKeys.length && handleUnrepresentable(schema, ctx, json, params, "Symbol keys cannot be represented in JSON Schema")) {
      return;
    }
    json.type = "object";
    json.properties = {};
    for (const key in shape) {
      assignProp(json.properties, key, processSchema(shape[key], ctx, {
        ...params,
        path: [...params.path, "properties", key]
      }));
    }
    const requiredKeys = [];
    for (const key of Object.keys(shape)) {
      const field = def.shape[key];
      if (ctx.io === "input" ? inputOptin(field) === void 0 : field._zod.optout === void 0) {
        requiredKeys.push(key);
      }
    }
    if (requiredKeys.length > 0) {
      json.required = requiredKeys;
    }
    if (def.catchall?._zod.def.type === "never") {
      json.additionalProperties = false;
    } else if (!def.catchall) {
      if (ctx.io === "output")
        json.additionalProperties = false;
    } else if (def.catchall) {
      json.additionalProperties = processSchema(def.catchall, ctx, {
        ...params,
        path: [...params.path, "additionalProperties"]
      });
    }
  };
  var unionProcessor = (schema, ctx, json, params) => {
    const def = schema._zod.def;
    const isExclusive = def.inclusive === false;
    const options3 = def.options.map((x, i2) => processSchema(x, ctx, {
      ...params,
      path: [...params.path, isExclusive ? "oneOf" : "anyOf", i2]
    }));
    if (isExclusive) {
      json.oneOf = options3;
    } else {
      json.anyOf = options3;
    }
  };
  var intersectionProcessor = (schema, ctx, json, params) => {
    const def = schema._zod.def;
    const a = processSchema(def.left, ctx, {
      ...params,
      path: [...params.path, "allOf", 0]
    });
    const b = processSchema(def.right, ctx, {
      ...params,
      path: [...params.path, "allOf", 1]
    });
    const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
    const allOf = [
      ...isSimpleIntersection(a) ? a.allOf : [a],
      ...isSimpleIntersection(b) ? b.allOf : [b]
    ];
    json.allOf = allOf;
    ctx.intersections.push(allOf);
  };
  var nullableProcessor = (schema, ctx, json, params) => {
    const def = schema._zod.def;
    const inner = processSchema(def.innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    if (ctx.target === "openapi-3.0") {
      seen.ref = def.innerType;
      json.nullable = true;
    } else {
      json.anyOf = [inner, { type: "null" }];
    }
  };
  var nonoptionalProcessor = (schema, ctx, _json, params) => {
    const def = schema._zod.def;
    processSchema(def.innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    seen.ref = def.innerType;
  };
  var UNREPRESENTABLE_DEFAULT = /* @__PURE__ */ Symbol();
  function serializeDefaultValue(value, schema, ctx, json, params) {
    let unrepresentable = false;
    const serialized = JSON.stringify(value, (_, val) => {
      if (typeof val !== "bigint")
        return val;
      unrepresentable = true;
      return null;
    });
    if (!unrepresentable)
      return JSON.parse(serialized);
    handleUnrepresentable(schema, ctx, json, params, "BigInt defaults cannot be represented in JSON Schema");
    return UNREPRESENTABLE_DEFAULT;
  }
  var defaultProcessor = (schema, ctx, json, params) => {
    const def = schema._zod.def;
    processSchema(def.innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    seen.ref = def.innerType;
    const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
    if (value !== UNREPRESENTABLE_DEFAULT)
      json.default = value;
  };
  var prefaultProcessor = (schema, ctx, json, params) => {
    const def = schema._zod.def;
    processSchema(def.innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    seen.ref = def.innerType;
    if (ctx.io !== "input")
      return;
    const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
    if (value !== UNREPRESENTABLE_DEFAULT)
      json._prefault = value;
  };
  var catchProcessor = (schema, ctx, json, params) => {
    const def = schema._zod.def;
    processSchema(def.innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    seen.ref = def.innerType;
    let catchValue;
    try {
      catchValue = def.catchValue(void 0);
    } catch {
      handleUnrepresentable(schema, ctx, json, params, "Dynamic catch values are not supported in JSON Schema");
      return;
    }
    json.default = catchValue;
  };
  var pipeProcessor = (schema, ctx, _json, params) => {
    const def = schema._zod.def;
    const inIsTransform = def.in._zod.traits.has("$ZodTransform");
    const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
    processSchema(innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    seen.ref = innerType;
  };
  var readonlyProcessor = (schema, ctx, json, params) => {
    const def = schema._zod.def;
    processSchema(def.innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    seen.ref = def.innerType;
    json.readOnly = true;
  };
  var optionalProcessor = (schema, ctx, _json, params) => {
    const def = schema._zod.def;
    processSchema(def.innerType, ctx, params);
    const seen = ctx.seen.get(schema);
    seen.ref = def.innerType;
  };

  // node_modules/zod/v4/classic/errors.js
  var _installedErrorProtos = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
  function _lazyMethod(proto, key, make) {
    Object.defineProperty(proto, key, {
      configurable: true,
      enumerable: false,
      get() {
        const value = make(this);
        Object.defineProperty(this, key, { value, configurable: true, writable: true });
        return value;
      },
      set(value) {
        Object.defineProperty(this, key, { value, configurable: true, writable: true });
      }
    });
  }
  var initializer2 = (inst, issues) => {
    $ZodError.init(inst, issues);
    inst.name = "ZodError";
    const proto = Object.getPrototypeOf(inst);
    if (_installedErrorProtos.has(proto))
      return;
    _installedErrorProtos.add(proto);
    _lazyMethod(proto, "format", (self2) => (mapper) => formatError(self2, mapper));
    _lazyMethod(proto, "flatten", (self2) => (mapper) => flattenError(self2, mapper));
    _lazyMethod(proto, "addIssue", (self2) => (issue2) => {
      self2.issues.push(issue2);
      self2.message = JSON.stringify(self2.issues, jsonStringifyReplacer, 2);
    });
    _lazyMethod(proto, "addIssues", (self2) => (issues2) => {
      self2.issues.push(...issues2);
      self2.message = JSON.stringify(self2.issues, jsonStringifyReplacer, 2);
    });
    Object.defineProperty(proto, "isEmpty", {
      configurable: true,
      enumerable: false,
      get() {
        return this.issues.length === 0;
      }
    });
  };
  var ZodRealError = /* @__PURE__ */ $constructor("ZodError", initializer2, void 0, {
    Parent: Error
  });

  // node_modules/zod/v4/classic/parse.js
  var parse = /* @__PURE__ */ _parse(ZodRealError);
  var parseAsync = /* @__PURE__ */ _parseAsync(ZodRealError);
  var safeParse = /* @__PURE__ */ _safeParse(ZodRealError);
  var safeParseAsync = /* @__PURE__ */ _safeParseAsync(ZodRealError);
  var encode = /* @__PURE__ */ _encode(ZodRealError);
  var decode = /* @__PURE__ */ _decode(ZodRealError);
  var encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
  var decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
  var safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
  var safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
  var safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
  var safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);

  // node_modules/zod/v4/classic/schemas.js
  function _ensureDefaultLocale() {
    if (!globalConfig.localeError)
      config(en_default());
  }
  function _ensureDefaultMemoizer() {
    if (!globalConfig.memoizer)
      config({ memoizer: memoizer() });
  }
  var ZodType = /* @__PURE__ */ $constructor("ZodType", (inst, def) => {
    _ensureDefaultLocale();
    $ZodType.init(inst, def);
    inst.def = def;
    inst.type = def.type;
    return inst;
  }, {
    check(...chks) {
      const def = this.def;
      return this.clone(util_exports.mergeDefs(def, {
        checks: [
          ...def.checks ?? [],
          ...chks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
        ]
      }), { parent: true });
    },
    with(...chks) {
      return this.check(...chks);
    },
    clone(def, params) {
      return clone(this, def, params);
    },
    brand() {
      return this;
    },
    register(reg, meta2) {
      reg.add(this, meta2);
      return this;
    },
    refine(check, params) {
      return this.check(refine(check, params));
    },
    superRefine(refinement, params) {
      return this.check(superRefine(refinement, params));
    },
    overwrite(fn) {
      return this.check(_overwrite(fn));
    },
    optional() {
      return optional(this);
    },
    exactOptional() {
      return exactOptional(this);
    },
    nullable() {
      return nullable(this);
    },
    nullish() {
      return optional(nullable(this));
    },
    nonoptional(params) {
      return nonoptional(this, params);
    },
    array() {
      return array(this);
    },
    or(arg) {
      return union([this, arg]);
    },
    and(arg) {
      return intersection(this, arg);
    },
    transform(tx) {
      return pipe(this, transform(tx));
    },
    default(d) {
      return _default(this, d);
    },
    prefault(d) {
      return prefault(this, d);
    },
    catch(params) {
      return _catch(this, params);
    },
    pipe(target) {
      return pipe(this, target);
    },
    readonly() {
      return readonly(this);
    },
    describe(description) {
      const cl = this.clone();
      globalRegistry.add(cl, { description });
      return cl;
    },
    meta(...args) {
      if (args.length === 0)
        return globalRegistry.get(this);
      const cl = this.clone();
      globalRegistry.add(cl, args[0]);
      return cl;
    },
    isOptional() {
      return this.safeParse(void 0).success;
    },
    isNullable() {
      return this.safeParse(null).success;
    },
    apply(fn, ...args) {
      return args.length === 0 ? fn(this) : fn(this, ...args);
    },
    // Overrides core's `~standard` to add `jsonSchema`. Must stay a prototype entry: redefining it per instance demotes instances to dictionary mode.
    get "~standard"() {
      return util_exports.hide(this, "~standard", {
        ...standardProps(this),
        jsonSchema: {
          input: createStandardJSONSchemaMethod(this, "input"),
          output: createStandardJSONSchemaMethod(this, "output")
        }
      });
    },
    set "~standard"(value) {
      util_exports.own(this, "~standard", value);
    },
    parse: function _parse2(data, params) {
      return parse(this, data, params, { callee: _parse2 });
    },
    parseAsync: async function _parseAsync2(data, params) {
      return await parseAsync(this, data, params, { callee: _parseAsync2 });
    },
    safeParse(data, params) {
      return safeParse(this, data, params);
    },
    async safeParseAsync(data, params) {
      return safeParseAsync(this, data, params);
    },
    // `spa` is an alias: same function object as `safeParseAsync`, as before.
    get spa() {
      return this?.safeParseAsync;
    },
    set spa(value) {
      util_exports.own(this, "spa", value);
    },
    validate(data, params) {
      return validate(this, data, params);
    },
    validateAsync(data, params) {
      return validateAsync(this, data, params);
    },
    encode: function _encode2(data, params) {
      return encode(this, data, params, { callee: _encode2 });
    },
    decode: function _decode2(data, params) {
      return decode(this, data, params, { callee: _decode2 });
    },
    encodeAsync: async function _encodeAsync2(data, params) {
      return await encodeAsync(this, data, params, { callee: _encodeAsync2 });
    },
    decodeAsync: async function _decodeAsync2(data, params) {
      return await decodeAsync(this, data, params, { callee: _decodeAsync2 });
    },
    safeEncode(data, params) {
      return safeEncode(this, data, params);
    },
    safeDecode(data, params) {
      return safeDecode(this, data, params);
    },
    async safeEncodeAsync(data, params) {
      return safeEncodeAsync(this, data, params);
    },
    async safeDecodeAsync(data, params) {
      return safeDecodeAsync(this, data, params);
    },
    toJSONSchema(params) {
      return createToJSONSchemaMethod(this, {})(params);
    },
    // Reads through to the registry on every access, so it must not cache.
    get description() {
      return globalRegistry.get(this)?.description;
    },
    // No setter: `schema._def = x` throws, as it did when `_def` was a non-writable own property.
    get _def() {
      return this._zod.def;
    }
  });
  var _ZodString = /* @__PURE__ */ $constructor(
    "_ZodString",
    (inst, def) => {
      $ZodString.init(inst, def);
      ZodType.init(inst, def);
      inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
    },
    /* @__PURE__ */ util_exports.derived({
      format: (inst) => aggregateChecks(inst).format ?? null,
      minLength: (inst) => aggregateChecks(inst).minimum ?? null,
      maxLength: (inst) => aggregateChecks(inst).maximum ?? null
    }, {
      regex(...args) {
        return this.check(_regex(...args));
      },
      includes(...args) {
        return this.check(_includes(...args));
      },
      startsWith(...args) {
        return this.check(_startsWith(...args));
      },
      endsWith(...args) {
        return this.check(_endsWith(...args));
      },
      min(...args) {
        return this.check(_minLength(...args));
      },
      max(...args) {
        return this.check(_maxLength(...args));
      },
      length(...args) {
        return this.check(_length(...args));
      },
      nonempty(...args) {
        return this.check(_minLength(1, ...args));
      },
      lowercase(params) {
        return this.check(_lowercase(params));
      },
      uppercase(params) {
        return this.check(_uppercase(params));
      },
      trim() {
        return this.check(_trim());
      },
      normalize(...args) {
        return this.check(_normalize(...args));
      },
      toLowerCase() {
        return this.check(_toLowerCase());
      },
      toUpperCase() {
        return this.check(_toUpperCase());
      },
      slugify() {
        return this.check(_slugify());
      }
    })
  );
  var ZodString = /* @__PURE__ */ $constructor("ZodString", (inst, def) => {
    $ZodString.init(inst, def);
    _ZodString.init(inst, def);
  }, {
    email(params) {
      return this.check(_email(ZodEmail, params));
    },
    url(params) {
      return this.check(_url(ZodURL, params));
    },
    jwt(params) {
      return this.check(_jwt(ZodJWT, params));
    },
    emoji(params) {
      return this.check(_emoji2(ZodEmoji, params));
    },
    guid(params) {
      return this.check(_guid(ZodGUID, params));
    },
    uuid(params) {
      return this.check(_uuid(ZodUUID, params));
    },
    uuidv4(params) {
      return this.check(_uuidv4(ZodUUID, params));
    },
    uuidv6(params) {
      return this.check(_uuidv6(ZodUUID, params));
    },
    uuidv7(params) {
      return this.check(_uuidv7(ZodUUID, params));
    },
    nanoid(params) {
      return this.check(_nanoid(ZodNanoID, params));
    },
    cuid(params) {
      return this.check(_cuid(ZodCUID, params));
    },
    cuid2(params) {
      return this.check(_cuid2(ZodCUID2, params));
    },
    ulid(params) {
      return this.check(_ulid(ZodULID, params));
    },
    base64(params) {
      return this.check(_base64(ZodBase64, params));
    },
    base64url(params) {
      return this.check(_base64url(ZodBase64URL, params));
    },
    xid(params) {
      return this.check(_xid(ZodXID, params));
    },
    ksuid(params) {
      return this.check(_ksuid(ZodKSUID, params));
    },
    ipv4(params) {
      return this.check(_ipv4(ZodIPv4, params));
    },
    ipv6(params) {
      return this.check(_ipv6(ZodIPv6, params));
    },
    cidrv4(params) {
      return this.check(_cidrv4(ZodCIDRv4, params));
    },
    cidrv6(params) {
      return this.check(_cidrv6(ZodCIDRv6, params));
    },
    e164(params) {
      return this.check(_e164(ZodE164, params));
    },
    datetime(params) {
      return this.check(_isoDateTime(ZodISODateTime, params));
    },
    date(params) {
      return this.check(_isoDate(ZodISODate, params));
    },
    time(params) {
      return this.check(_isoTime(ZodISOTime, params));
    },
    duration(params) {
      return this.check(_isoDuration(ZodISODuration, params));
    }
  });
  function string2(params) {
    return _string(ZodString, params);
  }
  var ZodStringFormat = /* @__PURE__ */ $constructor("ZodStringFormat", (inst, def) => {
    $ZodStringFormat.init(inst, def);
    _ZodString.init(inst, def);
  });
  var ZodISODateTime = /* @__PURE__ */ $constructor("ZodISODateTime", (inst, def) => {
    $ZodISODateTime.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodISODate = /* @__PURE__ */ $constructor("ZodISODate", (inst, def) => {
    $ZodISODate.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodISOTime = /* @__PURE__ */ $constructor("ZodISOTime", (inst, def) => {
    $ZodISOTime.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodISODuration = /* @__PURE__ */ $constructor("ZodISODuration", (inst, def) => {
    $ZodISODuration.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodEmail = /* @__PURE__ */ $constructor("ZodEmail", (inst, def) => {
    $ZodEmail.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodGUID = /* @__PURE__ */ $constructor("ZodGUID", (inst, def) => {
    $ZodGUID.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodUUID = /* @__PURE__ */ $constructor("ZodUUID", (inst, def) => {
    $ZodUUID.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodURL = /* @__PURE__ */ $constructor("ZodURL", (inst, def) => {
    $ZodURL.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodEmoji = /* @__PURE__ */ $constructor("ZodEmoji", (inst, def) => {
    $ZodEmoji.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodNanoID = /* @__PURE__ */ $constructor("ZodNanoID", (inst, def) => {
    $ZodNanoID.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodCUID = /* @__PURE__ */ $constructor("ZodCUID", (inst, def) => {
    $ZodCUID.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodCUID2 = /* @__PURE__ */ $constructor("ZodCUID2", (inst, def) => {
    $ZodCUID2.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodULID = /* @__PURE__ */ $constructor("ZodULID", (inst, def) => {
    $ZodULID.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodXID = /* @__PURE__ */ $constructor("ZodXID", (inst, def) => {
    $ZodXID.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodKSUID = /* @__PURE__ */ $constructor("ZodKSUID", (inst, def) => {
    $ZodKSUID.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodIPv4 = /* @__PURE__ */ $constructor("ZodIPv4", (inst, def) => {
    $ZodIPv4.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodIPv6 = /* @__PURE__ */ $constructor("ZodIPv6", (inst, def) => {
    $ZodIPv6.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodCIDRv4 = /* @__PURE__ */ $constructor("ZodCIDRv4", (inst, def) => {
    $ZodCIDRv4.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodCIDRv6 = /* @__PURE__ */ $constructor("ZodCIDRv6", (inst, def) => {
    $ZodCIDRv6.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodBase64 = /* @__PURE__ */ $constructor("ZodBase64", (inst, def) => {
    $ZodBase64.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodBase64URL = /* @__PURE__ */ $constructor("ZodBase64URL", (inst, def) => {
    $ZodBase64URL.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodE164 = /* @__PURE__ */ $constructor("ZodE164", (inst, def) => {
    $ZodE164.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodJWT = /* @__PURE__ */ $constructor("ZodJWT", (inst, def) => {
    $ZodJWT.init(inst, def);
    ZodStringFormat.init(inst, def);
  });
  var ZodNumber = /* @__PURE__ */ $constructor(
    "ZodNumber",
    (inst, def) => {
      $ZodNumber.init(inst, def);
      ZodType.init(inst, def);
      inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
      inst.isFinite = true;
    },
    /* @__PURE__ */ util_exports.derived({
      minValue: (inst) => {
        const { minimum, exclusiveMinimum } = aggregateChecks(inst);
        return Math.max(minimum ?? Number.NEGATIVE_INFINITY, exclusiveMinimum ?? Number.NEGATIVE_INFINITY);
      },
      maxValue: (inst) => {
        const { maximum, exclusiveMaximum } = aggregateChecks(inst);
        return Math.min(maximum ?? Number.POSITIVE_INFINITY, exclusiveMaximum ?? Number.POSITIVE_INFINITY);
      },
      isInt: (inst) => {
        const { isInt, multipleOf } = aggregateChecks(inst);
        return !!isInt || !!multipleOf?.some(Number.isSafeInteger);
      },
      format: (inst) => aggregateChecks(inst).format ?? null
    }, {
      gt(value, params) {
        return this.check(_gt(value, params));
      },
      gte(value, params) {
        return this.check(_gte(value, params));
      },
      min(value, params) {
        return this.check(_gte(value, params));
      },
      lt(value, params) {
        return this.check(_lt(value, params));
      },
      lte(value, params) {
        return this.check(_lte(value, params));
      },
      max(value, params) {
        return this.check(_lte(value, params));
      },
      int(params) {
        return this.check(int(params));
      },
      safe(params) {
        return this.check(int(params));
      },
      positive(params) {
        return this.check(_gt(0, params));
      },
      nonnegative(params) {
        return this.check(_gte(0, params));
      },
      negative(params) {
        return this.check(_lt(0, params));
      },
      nonpositive(params) {
        return this.check(_lte(0, params));
      },
      multipleOf(value, params) {
        return this.check(_multipleOf(value, params));
      },
      step(value, params) {
        return this.check(_multipleOf(value, params));
      },
      finite() {
        return this;
      }
    })
  );
  function number2(params) {
    return _number(ZodNumber, params);
  }
  var ZodNumberFormat = /* @__PURE__ */ $constructor("ZodNumberFormat", (inst, def) => {
    $ZodNumberFormat.init(inst, def);
    ZodNumber.init(inst, def);
  });
  function int(params) {
    return _int(ZodNumberFormat, params);
  }
  var ZodBoolean = /* @__PURE__ */ $constructor("ZodBoolean", (inst, def) => {
    $ZodBoolean.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
  });
  function boolean2(params) {
    return _boolean(ZodBoolean, params);
  }
  var ZodUnknown = /* @__PURE__ */ $constructor("ZodUnknown", (inst, def) => {
    $ZodUnknown.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => unknownProcessor(inst, ctx, json, params);
  });
  function unknown() {
    return _unknown(ZodUnknown);
  }
  var ZodNever = /* @__PURE__ */ $constructor("ZodNever", (inst, def) => {
    $ZodNever.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
  });
  function never(params) {
    return _never(ZodNever, params);
  }
  var ZodArray = /* @__PURE__ */ $constructor("ZodArray", (inst, def) => {
    _ensureDefaultMemoizer();
    $ZodArray.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
    inst.element = def.element;
  }, {
    min(n, params) {
      return this.check(_minLength(n, params));
    },
    nonempty(params) {
      return this.check(_minLength(1, params));
    },
    max(n, params) {
      return this.check(_maxLength(n, params));
    },
    length(n, params) {
      return this.check(_length(n, params));
    },
    unwrap() {
      return this.element;
    }
  });
  function array(element, params) {
    return _array(ZodArray, element, params);
  }
  var ZodObject = /* @__PURE__ */ $constructor("ZodObject", (inst, def) => {
    _ensureDefaultMemoizer();
    $ZodObjectJIT.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
    util_exports.installLazyProp(inst, "shape", (self2) => self2._zod.def.shape, false);
  }, {
    keyof() {
      return _enum(Object.keys(this._zod.def.shape));
    },
    catchall(catchall) {
      return this.clone(util_exports.mergeDefs(this._zod.def, { catchall }));
    },
    passthrough() {
      return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: unknown() }));
    },
    loose() {
      return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: unknown() }));
    },
    strict() {
      return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: never() }));
    },
    strip() {
      return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: void 0 }));
    },
    extend(incoming) {
      return util_exports.extend(this, incoming);
    },
    safeExtend(incoming) {
      return util_exports.safeExtend(this, incoming);
    },
    merge(other) {
      return util_exports.merge(this, other);
    },
    pick(mask) {
      return util_exports.pick(this, mask);
    },
    omit(mask) {
      return util_exports.omit(this, mask);
    },
    partial(...args) {
      return util_exports.partial(ZodOptional, this, args[0]);
    },
    exactPartial(...args) {
      return util_exports.partial(ZodExactOptional, this, args[0], "exactPartial");
    },
    required(...args) {
      return util_exports.required(ZodNonOptional, this, args[0]);
    }
  });
  function object(shape, params) {
    const def = {
      type: "object",
      shape: shape ?? {},
      ...util_exports.normalizeParams(params)
    };
    return new ZodObject(def);
  }
  var ZodUnion = /* @__PURE__ */ $constructor("ZodUnion", (inst, def) => {
    $ZodUnion.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
    inst.options = def.options;
  });
  function union(options3, params) {
    return new ZodUnion({
      type: "union",
      options: options3,
      ...util_exports.normalizeParams(params)
    });
  }
  var ZodIntersection = /* @__PURE__ */ $constructor("ZodIntersection", (inst, def) => {
    $ZodIntersection.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
  });
  function intersection(left, right) {
    return new ZodIntersection({
      type: "intersection",
      left,
      right
    });
  }
  var ZodEnum = /* @__PURE__ */ $constructor("ZodEnum", (inst, def) => {
    $ZodEnum.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
    inst.enum = def.entries;
    inst.options = [...inst._zod.values];
    const keys2 = new Set(Object.keys(def.entries));
    inst.extract = (values, params) => {
      const newEntries = {};
      for (const value of values) {
        if (keys2.has(value)) {
          newEntries[value] = def.entries[value];
        } else
          throw new Error(`Key ${value} not found in enum`);
      }
      return new ZodEnum({
        ...def,
        checks: [],
        ...util_exports.normalizeParams(params),
        entries: newEntries
      });
    };
    inst.exclude = (values, params) => {
      const newEntries = { ...def.entries };
      for (const value of values) {
        if (keys2.has(value)) {
          delete newEntries[value];
        } else
          throw new Error(`Key ${value} not found in enum`);
      }
      return new ZodEnum({
        ...def,
        checks: [],
        ...util_exports.normalizeParams(params),
        entries: newEntries
      });
    };
  });
  function _enum(values, params) {
    const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
    return new ZodEnum({
      type: "enum",
      entries,
      ...util_exports.normalizeParams(params)
    });
  }
  var ZodTransform = /* @__PURE__ */ $constructor("ZodTransform", (inst, def) => {
    _ensureDefaultMemoizer();
    $ZodTransform.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
    inst._zod.parse = (payload, _ctx) => {
      if (_ctx.direction === "backward") {
        throw new $ZodEncodeError(inst.constructor.name);
      }
      payload.addIssue = (issue2) => {
        if (typeof issue2 === "string") {
          payload.issues.push(util_exports.issue(issue2, payload.value, def));
        } else {
          const _issue = issue2;
          if (_issue.fatal)
            _issue.continue = false;
          _issue.code ?? (_issue.code = "custom");
          if (!("input" in _issue))
            _issue.input = payload.value;
          _issue.inst ?? (_issue.inst = inst);
          payload.issues.push(util_exports.issue(_issue));
        }
      };
      const output = def.transform(payload.value, payload);
      if (output instanceof Promise) {
        return output.then((output2) => {
          payload.value = output2;
          return payload;
        });
      }
      payload.value = output;
      return payload;
    };
  });
  function transform(fn) {
    return new ZodTransform({
      type: "transform",
      transform: fn
    });
  }
  var ZodOptional = /* @__PURE__ */ $constructor("ZodOptional", (inst, def) => {
    $ZodOptional.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
  });
  function optional(innerType) {
    return new ZodOptional({
      type: "optional",
      innerType
    });
  }
  var ZodExactOptional = /* @__PURE__ */ $constructor("ZodExactOptional", (inst, def) => {
    $ZodExactOptional.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
  });
  function exactOptional(innerType) {
    return new ZodExactOptional({
      type: "optional",
      innerType
    });
  }
  var ZodNullable = /* @__PURE__ */ $constructor("ZodNullable", (inst, def) => {
    $ZodNullable.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
  });
  function nullable(innerType) {
    return new ZodNullable({
      type: "nullable",
      innerType
    });
  }
  var ZodDefault = /* @__PURE__ */ $constructor("ZodDefault", (inst, def) => {
    $ZodDefault.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
    inst.removeDefault = inst.unwrap;
  });
  function _default(innerType, defaultValue) {
    return new ZodDefault({
      type: "default",
      innerType,
      get defaultValue() {
        return typeof defaultValue === "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
      }
    });
  }
  var ZodPrefault = /* @__PURE__ */ $constructor("ZodPrefault", (inst, def) => {
    $ZodPrefault.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
  });
  function prefault(innerType, defaultValue) {
    return new ZodPrefault({
      type: "prefault",
      innerType,
      get defaultValue() {
        return typeof defaultValue === "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
      }
    });
  }
  var ZodNonOptional = /* @__PURE__ */ $constructor("ZodNonOptional", (inst, def) => {
    $ZodNonOptional.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
  });
  function nonoptional(innerType, params) {
    return new ZodNonOptional({
      type: "nonoptional",
      innerType,
      ...util_exports.normalizeParams(params)
    });
  }
  var ZodCatch = /* @__PURE__ */ $constructor("ZodCatch", (inst, def) => {
    $ZodCatch.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
    inst.removeCatch = inst.unwrap;
  });
  function _catch(innerType, catchValue) {
    return new ZodCatch({
      type: "catch",
      innerType,
      catchValue: typeof catchValue === "function" ? catchValue : util_exports.constantCatch(catchValue)
    });
  }
  var ZodPipe = /* @__PURE__ */ $constructor("ZodPipe", (inst, def) => {
    $ZodPipe.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
    inst.in = def.in;
    inst.out = def.out;
  });
  function pipe(in_, out) {
    return new ZodPipe({
      type: "pipe",
      in: in_,
      out
      // ...util.normalizeParams(params),
    });
  }
  var ZodReadonly = /* @__PURE__ */ $constructor("ZodReadonly", (inst, def) => {
    $ZodReadonly.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
    inst.unwrap = () => inst._zod.def.innerType;
  });
  function readonly(innerType) {
    return new ZodReadonly({
      type: "readonly",
      innerType
    });
  }
  var ZodCustom = /* @__PURE__ */ $constructor("ZodCustom", (inst, def) => {
    $ZodCustom.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
  });
  function refine(fn, _params = {}) {
    return _refine(ZodCustom, fn, _params);
  }
  function superRefine(fn, params) {
    return _superRefine(fn, params);
  }

  // src/domain/schema.ts
  config({ jitless: true });
  var text = string2().trim().nullish();
  var flag = boolean2().nullish();
  var id = union([string2().trim(), number2().int()]).transform(String).nullish();
  var receiptSchema = string2().regex(/^[A-Z]{3}(?:\d{10}|\*\d{9})$/);
  function receiptNumber(value) {
    return receiptSchema.safeParse(value.toUpperCase().replace(/[\s-]/g, "")).data;
  }
  var list = object({
    data: array(
      object({
        receiptNumber: text,
        receipt_number: text,
        caseNumber: text.catch(void 0),
        number: text.catch(void 0)
      })
    )
  });
  function plainText(value) {
    return value.replace(/<[^>]*>/g, " ").replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/gi, (entity) => {
      const entities = {
        "&amp;": "&",
        "&lt;": "<",
        "&gt;": ">",
        "&quot;": '"',
        "&apos;": "'",
        "&#39;": "'",
        "&nbsp;": " "
      };
      return entities[entity.toLowerCase()] ?? entity;
    }).replace(/\s+/g, " ").trim();
  }
  var wording = string2().transform(plainText).nullish();
  var notice = object({
    receiptNumber: text,
    letterId: id,
    noticeId: id,
    noticeText: wording,
    noticeTextSpanish: wording,
    trackingNumber: text,
    carrier: text,
    generationDate: text,
    appointmentDateTime: text,
    actionType: text
  }).refine(
    (n) => Boolean(
      n.letterId || n.noticeId || n.generationDate || n.appointmentDateTime || n.actionType || n.noticeText || n.noticeTextSpanish || n.trackingNumber
    )
  );
  var event = object({
    eventId: id,
    eventCode: id,
    eventDescription: wording,
    jurisdiction: text,
    jurisdictionDescription: text,
    eventDateTime: text,
    eventTimestamp: text,
    createdAt: text,
    createdAtTimestamp: text,
    updatedAt: text,
    updatedAtTimestamp: text
  });
  var evidence = object({
    noticeId: id,
    requestId: id,
    actionType: text,
    generationDate: text,
    expirationDate: text,
    responseCount: number2().int().nonnegative().nullish(),
    latestResponseDate: text,
    isRespondedTo: flag,
    isExpired: flag,
    finalized: flag
  });
  var detail = object({
    receiptNumber: receiptSchema,
    formType: text,
    formName: text,
    submissionTimestamp: text,
    submissionDate: text,
    updatedAt: text,
    updatedAtTimestamp: text,
    closed: flag,
    actionRequired: flag,
    elisChannelType: text,
    isPremiumProcessed: flag,
    ackedByAdjudicatorAndCms: flag,
    cmsFailure: flag,
    nonElisPaperFiled: flag,
    noticeMailingPrefIndicator: flag,
    docMailingPrefIndicator: flag,
    areAllGroupStatusesComplete: flag,
    areAllGroupMembersAuthorizedForTravel: flag,
    notices: array(notice).nullish(),
    events: array(event).nullish(),
    evidenceRequests: array(evidence).nullish()
  }).refine(
    (x) => Boolean(
      x.formType || x.formName || x.submissionDate || x.updatedAtTimestamp || x.closed != null || x.actionRequired != null || x.notices || x.events || x.evidenceRequests
    )
  );
  var history = object({
    date: text,
    actionCode: text,
    statusTitle: wording,
    statusTitleSpanish: wording,
    statusText: wording,
    statusTextSpanish: wording,
    description: wording,
    text: wording,
    jurisdiction: text,
    jurisdictionDescription: text
  });
  var accountStatus = object({
    receiptNumber: receiptSchema,
    formType: text,
    currentActionCode: text,
    currentActionCodeDate: text,
    statusTitle: wording,
    statusTitleSpanish: wording,
    statusText: wording,
    statusTextSpanish: wording,
    jurisdiction: text,
    jurisdictionDescription: text,
    isPremiumProcessed: flag,
    isPremiumRefunded: flag,
    historicalCaseStatuses: array(history).nullish()
  });
  var official = object({
    case_status: object({
      receiptNumber: receiptSchema,
      formType: text,
      submittedDate: text,
      modifiedDate: text,
      current_case_status_text_en: wording,
      current_case_status_desc_en: wording,
      current_case_status_text_es: wording,
      current_case_status_desc_es: wording,
      hist_case_status: array(
        object({
          date: text,
          completed_text_en: wording,
          completed_text_es: wording
        })
      ).nullish()
    })
  }).transform(({ case_status: x }) => ({
    receiptNumber: x.receiptNumber,
    formType: x.formType,
    submittedDate: x.receiptNumber.startsWith("IOE") ? void 0 : x.submittedDate,
    modifiedDate: x.receiptNumber.startsWith("IOE") ? void 0 : x.modifiedDate,
    statusTitle: x.current_case_status_text_en,
    statusText: x.current_case_status_desc_en,
    statusTitleSpanish: x.current_case_status_text_es,
    statusTextSpanish: x.current_case_status_desc_es,
    historicalCaseStatuses: x.hist_case_status?.map((row) => ({
      date: row.date,
      statusTitle: row.completed_text_en,
      statusTitleSpanish: row.completed_text_es
    }))
  }));
  var status = union([object({ data: accountStatus }).transform((x) => x.data), official]).refine(
    (x) => Boolean(
      x.statusTitle || x.statusText || x.statusTitleSpanish || x.statusTextSpanish || x.currentActionCode || x.currentActionCodeDate || x.jurisdiction || x.jurisdictionDescription || x.historicalCaseStatuses?.length
    )
  );
  var documents = array(
    object({
      contentId: id,
      fileName: text,
      type: text,
      createDate: text,
      sourceType: text
    }).refine((x) => Boolean(x.contentId || x.fileName || x.type))
  );
  var endpoints = {
    detail: object({ data: detail }).transform((x) => x.data),
    status,
    documents: object({ data: documents }).transform((x) => x.data)
  };
  var sources = ["detail", "status", "documents"];

  // src/services/uscis.ts
  var origin = "https://my.uscis.gov";
  var base = `${origin}/account/case-service/api/`;
  var SignedOut = class extends Error {
  };
  var failed = (error2) => ({ ok: false, error: error2 });
  async function request(path, signal) {
    signal.throwIfAborted();
    let response;
    try {
      response = await fetch(base + path, {
        method: "GET",
        credentials: "same-origin",
        mode: "same-origin",
        redirect: "manual",
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: AbortSignal.any([signal, AbortSignal.timeout(15e3)])
      });
    } catch {
      signal.throwIfAborted();
      return failed("network");
    }
    const type2 = response.headers.get("Content-Type")?.toLowerCase() || "";
    if (response.type === "opaqueredirect" || response.ok && type2.includes("text/html"))
      throw new SignedOut();
    if (response.status === 401 || response.status === 403) return failed("restricted");
    if (response.status === 429) return failed("busy");
    if (!response.ok) return failed(response.status >= 500 ? "network" : "unavailable");
    if (response.status === 204) return failed("empty");
    if (!type2.includes("json")) return failed("format");
    try {
      return { ok: true, value: await response.json() };
    } catch {
      signal.throwIfAborted();
      return failed("format");
    }
  }
  async function session(signal) {
    const result = await request("cases", signal);
    if (!result.ok) throw new SignedOut();
    const parsed = list.safeParse(result.value);
    if (!parsed.success) throw new SignedOut();
    return parsed.data.data.flatMap((item) => {
      const value = [item.receiptNumber, item.receipt_number, item.caseNumber, item.number].find(
        (n) => n && receiptNumber(n)
      );
      return value ? [value] : [];
    });
  }
  function discover(visible, fromList) {
    const matches = visible.matchAll(
      /\b(?:receipt(?:\s*(?:number|no\.?))?|n[uú]mero\s+de\s+recibo|recibo)\s*#?\s*:?\s*([a-z]{3}[-\s]?[\d*](?:-?\d){9})\b/gi
    );
    const numbers = /* @__PURE__ */ new Set();
    function add(value) {
      const receipt = receiptNumber(value);
      if (receipt) numbers.add(receipt);
    }
    for (const value of fromList) add(value);
    for (const match of matches) {
      const prefix = visible.slice(Math.max(0, match.index - 24), match.index);
      if (/\b(?:example|sample|ejemplo)[\s:.-]*$/i.test(prefix)) continue;
      add(match[1] ?? "");
    }
    return [...numbers];
  }
  function watchReceipts(found, update, onScan) {
    const page = location.href;
    let previous;
    let timer;
    function scan() {
      timer = void 0;
      if (location.href !== page) return;
      const root = document.querySelector("main,[role=main]") ?? document.body;
      const visible = root.getClientRects().length ? root.innerText : "";
      const receipts = discover(visible, found);
      onScan?.(root);
      const key = receipts.join(",");
      if (key === previous) return;
      previous = key;
      update(receipts);
    }
    const observer = new MutationObserver(() => {
      if (timer === void 0) timer = window.setTimeout(scan, 200);
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["class", "hidden", "style", "open"]
    });
    scan();
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }
  async function readCase(receipt, signal) {
    const n = encodeURIComponent(receiptSchema.parse(receipt));
    const raw = {};
    const paths = {
      detail: `cases/${n}`,
      status: `case_status/${n}`,
      documents: `cases/${n}/documents`
    };
    let busy = false;
    let restricted = false;
    let checkedSession = false;
    async function get(key) {
      if (busy) return failed("busy");
      if (restricted) return failed("restricted");
      const result = await request(paths[key], signal);
      if (!result.ok) {
        if (result.error === "restricted" && !checkedSession) {
          await session(signal);
          checkedSession = true;
        }
        busy = result.error === "busy";
        if (result.error === "restricted" && (key === "detail" || !raw.detail)) restricted = true;
        return result;
      }
      if (result.value && typeof result.value === "object" && "data" in result.value && result.value.data === null)
        return failed("empty");
      const parsed = endpoints[key].safeParse(result.value);
      if (!parsed.success) return failed("format");
      const data = parsed.data;
      if (!Array.isArray(data) && data.receiptNumber !== receipt) return failed("format");
      if ("notices" in data && data.notices?.some((x) => x.receiptNumber && x.receiptNumber !== receipt))
        return failed("format");
      raw[key] = result.value;
      return { ok: true, value: data };
    }
    const readings = {
      detail: await get("detail"),
      status: await get("status"),
      documents: await get("documents")
    };
    signal.throwIfAborted();
    return { readings, raw, busy };
  }

  // node_modules/dexie/dist/dexie.mjs
  var extendStatics = function(d, b) {
    extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
      d2.__proto__ = b2;
    } || function(d2, b2) {
      for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
    };
    return extendStatics(d, b);
  };
  function __extends(d, b) {
    if (typeof b !== "function" && b !== null)
      throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
    extendStatics(d, b);
    function __() {
      this.constructor = d;
    }
    d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
  }
  var __assign = function() {
    __assign = Object.assign || function __assign2(t) {
      for (var s, i2 = 1, n = arguments.length; i2 < n; i2++) {
        s = arguments[i2];
        for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
      }
      return t;
    };
    return __assign.apply(this, arguments);
  };
  function __spreadArray(to, from, pack) {
    if (pack || arguments.length === 2) for (var i2 = 0, l = from.length, ar; i2 < l; i2++) {
      if (ar || !(i2 in from)) {
        if (!ar) ar = Array.prototype.slice.call(from, 0, i2);
        ar[i2] = from[i2];
      }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
  }
  var _global = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : global;
  var keys = Object.keys;
  var isArray2 = Array.isArray;
  if (typeof Promise !== "undefined" && !_global.Promise) {
    _global.Promise = Promise;
  }
  function extend2(obj, extension) {
    if (typeof extension !== "object")
      return obj;
    keys(extension).forEach(function(key) {
      obj[key] = extension[key];
    });
    return obj;
  }
  var getProto = Object.getPrototypeOf;
  var _hasOwn = {}.hasOwnProperty;
  function hasOwn(obj, prop) {
    return _hasOwn.call(obj, prop);
  }
  function props(proto, extension) {
    if (typeof extension === "function")
      extension = extension(getProto(proto));
    (typeof Reflect === "undefined" ? keys : Reflect.ownKeys)(extension).forEach(function(key) {
      setProp(proto, key, extension[key]);
    });
  }
  var defineProperty = Object.defineProperty;
  function setProp(obj, prop, functionOrGetSet, options3) {
    defineProperty(obj, prop, extend2(functionOrGetSet && hasOwn(functionOrGetSet, "get") && typeof functionOrGetSet.get === "function" ? {
      get: functionOrGetSet.get,
      set: functionOrGetSet.set,
      configurable: true
    } : { value: functionOrGetSet, configurable: true, writable: true }, options3));
  }
  function derive(Child) {
    return {
      from: function(Parent) {
        Child.prototype = Object.create(Parent.prototype);
        setProp(Child.prototype, "constructor", Child);
        return {
          extend: props.bind(null, Child.prototype)
        };
      }
    };
  }
  var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
  function getPropertyDescriptor(obj, prop) {
    var pd = getOwnPropertyDescriptor(obj, prop);
    var proto;
    return pd || (proto = getProto(obj)) && getPropertyDescriptor(proto, prop);
  }
  var _slice = [].slice;
  function slice2(args, start2, end) {
    return _slice.call(args, start2, end);
  }
  function override(origFunc, overridedFactory) {
    return overridedFactory(origFunc);
  }
  function assert2(b) {
    if (!b)
      throw new Error("Assertion Failed");
  }
  function asap$1(fn) {
    if (_global.setImmediate)
      setImmediate(fn);
    else
      setTimeout(fn, 0);
  }
  function arrayToObject(array2, extractor) {
    return array2.reduce(function(result, item, i2) {
      var nameAndValue = extractor(item, i2);
      if (nameAndValue)
        result[nameAndValue[0]] = nameAndValue[1];
      return result;
    }, {});
  }
  function getByKeyPath(obj, keyPath) {
    if (typeof keyPath === "string" && hasOwn(obj, keyPath))
      return obj[keyPath];
    if (!keyPath)
      return obj;
    if (typeof keyPath !== "string") {
      var rv = [];
      for (var i2 = 0, l = keyPath.length; i2 < l; ++i2) {
        var val = getByKeyPath(obj, keyPath[i2]);
        rv.push(val);
      }
      return rv;
    }
    var period = keyPath.indexOf(".");
    if (period !== -1) {
      var innerObj = obj[keyPath.substr(0, period)];
      return innerObj == null ? void 0 : getByKeyPath(innerObj, keyPath.substr(period + 1));
    }
    return void 0;
  }
  function setByKeyPath(obj, keyPath, value) {
    if (!obj || keyPath === void 0)
      return;
    if ("isFrozen" in Object && Object.isFrozen(obj))
      return;
    if (typeof keyPath !== "string" && "length" in keyPath) {
      assert2(typeof value !== "string" && "length" in value);
      for (var i2 = 0, l = keyPath.length; i2 < l; ++i2) {
        setByKeyPath(obj, keyPath[i2], value[i2]);
      }
    } else {
      var period = keyPath.indexOf(".");
      if (period !== -1) {
        var currentKeyPath = keyPath.substr(0, period);
        var remainingKeyPath = keyPath.substr(period + 1);
        if (remainingKeyPath === "")
          if (value === void 0) {
            if (isArray2(obj) && !isNaN(parseInt(currentKeyPath)))
              obj.splice(currentKeyPath, 1);
            else
              delete obj[currentKeyPath];
          } else
            obj[currentKeyPath] = value;
        else {
          var innerObj = obj[currentKeyPath];
          if (!innerObj || !hasOwn(obj, currentKeyPath)) {
            if (value === void 0)
              return;
            innerObj = obj[currentKeyPath] = {};
          }
          setByKeyPath(innerObj, remainingKeyPath, value);
        }
      } else {
        if (value === void 0) {
          if (isArray2(obj) && !isNaN(parseInt(keyPath)))
            obj.splice(keyPath, 1);
          else
            delete obj[keyPath];
        } else
          obj[keyPath] = value;
      }
    }
  }
  function delByKeyPath(obj, keyPath) {
    if (typeof keyPath === "string")
      setByKeyPath(obj, keyPath, void 0);
    else if ("length" in keyPath)
      [].map.call(keyPath, function(kp) {
        setByKeyPath(obj, kp, void 0);
      });
  }
  function shallowClone2(obj) {
    var rv = {};
    for (var m in obj) {
      if (hasOwn(obj, m))
        rv[m] = obj[m];
    }
    return rv;
  }
  var concat = [].concat;
  function flatten(a) {
    return concat.apply([], a);
  }
  var intrinsicTypeNames = "BigUint64Array,BigInt64Array,Array,Boolean,String,Date,RegExp,Blob,File,FileList,FileSystemFileHandle,FileSystemDirectoryHandle,ArrayBuffer,DataView,Uint8ClampedArray,ImageBitmap,ImageData,Map,Set,CryptoKey".split(",").concat(flatten([8, 16, 32, 64].map(function(num) {
    return ["Int", "Uint", "Float"].map(function(t) {
      return t + num + "Array";
    });
  }))).filter(function(t) {
    return _global[t];
  });
  var intrinsicTypes = new Set(intrinsicTypeNames.map(function(t) {
    return _global[t];
  }));
  function cloneSimpleObjectTree(o) {
    var rv = {};
    for (var k in o)
      if (hasOwn(o, k)) {
        var v = o[k];
        rv[k] = !v || typeof v !== "object" || intrinsicTypes.has(v.constructor) ? v : cloneSimpleObjectTree(v);
      }
    return rv;
  }
  var circularRefs = null;
  function deepClone(any) {
    circularRefs = /* @__PURE__ */ new WeakMap();
    var rv = innerDeepClone(any);
    circularRefs = null;
    return rv;
  }
  function innerDeepClone(x) {
    if (!x || typeof x !== "object")
      return x;
    var rv = circularRefs.get(x);
    if (rv)
      return rv;
    if (isArray2(x)) {
      rv = [];
      circularRefs.set(x, rv);
      for (var i2 = 0, l = x.length; i2 < l; ++i2) {
        rv.push(innerDeepClone(x[i2]));
      }
    } else if (intrinsicTypes.has(x.constructor)) {
      rv = x;
    } else {
      var proto = getProto(x);
      rv = proto === Object.prototype ? {} : Object.create(proto);
      circularRefs.set(x, rv);
      for (var prop in x) {
        if (hasOwn(x, prop)) {
          rv[prop] = innerDeepClone(x[prop]);
        }
      }
    }
    return rv;
  }
  var toString = {}.toString;
  function toStringTag(o) {
    return toString.call(o).slice(8, -1);
  }
  var iteratorSymbol = typeof Symbol !== "undefined" ? Symbol.iterator : "@@iterator";
  var getIteratorOf = typeof iteratorSymbol === "symbol" ? function(x) {
    var i2;
    return x != null && (i2 = x[iteratorSymbol]) && i2.apply(x);
  } : function() {
    return null;
  };
  function delArrayItem(a, x) {
    var i2 = a.indexOf(x);
    if (i2 >= 0)
      a.splice(i2, 1);
    return i2 >= 0;
  }
  var NO_CHAR_ARRAY = {};
  function getArrayOf(arrayLike) {
    var i2, a, x, it;
    if (arguments.length === 1) {
      if (isArray2(arrayLike))
        return arrayLike.slice();
      if (this === NO_CHAR_ARRAY && typeof arrayLike === "string")
        return [arrayLike];
      if (it = getIteratorOf(arrayLike)) {
        a = [];
        while (x = it.next(), !x.done)
          a.push(x.value);
        return a;
      }
      if (arrayLike == null)
        return [arrayLike];
      i2 = arrayLike.length;
      if (typeof i2 === "number") {
        a = new Array(i2);
        while (i2--)
          a[i2] = arrayLike[i2];
        return a;
      }
      return [arrayLike];
    }
    i2 = arguments.length;
    a = new Array(i2);
    while (i2--)
      a[i2] = arguments[i2];
    return a;
  }
  var isAsyncFunction = typeof Symbol !== "undefined" ? function(fn) {
    return fn[Symbol.toStringTag] === "AsyncFunction";
  } : function() {
    return false;
  };
  var dexieErrorNames = [
    "Modify",
    "Bulk",
    "OpenFailed",
    "VersionChange",
    "Schema",
    "Upgrade",
    "InvalidTable",
    "MissingAPI",
    "NoSuchDatabase",
    "InvalidArgument",
    "SubTransaction",
    "Unsupported",
    "Internal",
    "DatabaseClosed",
    "PrematureCommit",
    "ForeignAwait"
  ];
  var idbDomErrorNames = [
    "Unknown",
    "Constraint",
    "Data",
    "TransactionInactive",
    "ReadOnly",
    "Version",
    "NotFound",
    "InvalidState",
    "InvalidAccess",
    "Abort",
    "Timeout",
    "QuotaExceeded",
    "Syntax",
    "DataClone"
  ];
  var errorList = dexieErrorNames.concat(idbDomErrorNames);
  var defaultTexts = {
    VersionChanged: "Database version changed by other database connection",
    DatabaseClosed: "Database has been closed",
    Abort: "Transaction aborted",
    TransactionInactive: "Transaction has already completed or failed",
    MissingAPI: "IndexedDB API missing. Please visit https://tinyurl.com/y2uuvskb"
  };
  function DexieError(name, msg) {
    this.name = name;
    this.message = msg;
  }
  derive(DexieError).from(Error).extend({
    toString: function() {
      return this.name + ": " + this.message;
    }
  });
  function getMultiErrorMessage(msg, failures) {
    return msg + ". Errors: " + Object.keys(failures).map(function(key) {
      return failures[key].toString();
    }).filter(function(v, i2, s) {
      return s.indexOf(v) === i2;
    }).join("\n");
  }
  function ModifyError(msg, failures, successCount, failedKeys) {
    this.failures = failures;
    this.failedKeys = failedKeys;
    this.successCount = successCount;
    this.message = getMultiErrorMessage(msg, failures);
  }
  derive(ModifyError).from(DexieError);
  function BulkError(msg, failures) {
    this.name = "BulkError";
    this.failures = Object.keys(failures).map(function(pos) {
      return failures[pos];
    });
    this.failuresByPos = failures;
    this.message = getMultiErrorMessage(msg, this.failures);
  }
  derive(BulkError).from(DexieError);
  var errnames = errorList.reduce(function(obj, name) {
    return obj[name] = name + "Error", obj;
  }, {});
  var BaseException = DexieError;
  var exceptions = errorList.reduce(function(obj, name) {
    var fullName = name + "Error";
    function DexieError2(msgOrInner, inner) {
      this.name = fullName;
      if (!msgOrInner) {
        this.message = defaultTexts[name] || fullName;
        this.inner = null;
      } else if (typeof msgOrInner === "string") {
        this.message = "".concat(msgOrInner).concat(!inner ? "" : "\n " + inner);
        this.inner = inner || null;
      } else if (typeof msgOrInner === "object") {
        this.message = "".concat(msgOrInner.name, " ").concat(msgOrInner.message);
        this.inner = msgOrInner;
      }
    }
    derive(DexieError2).from(BaseException);
    obj[name] = DexieError2;
    return obj;
  }, {});
  exceptions.Syntax = SyntaxError;
  exceptions.Type = TypeError;
  exceptions.Range = RangeError;
  var exceptionMap = idbDomErrorNames.reduce(function(obj, name) {
    obj[name + "Error"] = exceptions[name];
    return obj;
  }, {});
  function mapError(domError, message) {
    if (!domError || domError instanceof DexieError || domError instanceof TypeError || domError instanceof SyntaxError || !domError.name || !exceptionMap[domError.name])
      return domError;
    var rv = new exceptionMap[domError.name](message || domError.message, domError);
    if ("stack" in domError) {
      setProp(rv, "stack", {
        get: function() {
          return this.inner.stack;
        }
      });
    }
    return rv;
  }
  var fullNameExceptions = errorList.reduce(function(obj, name) {
    if (["Syntax", "Type", "Range"].indexOf(name) === -1)
      obj[name + "Error"] = exceptions[name];
    return obj;
  }, {});
  fullNameExceptions.ModifyError = ModifyError;
  fullNameExceptions.DexieError = DexieError;
  fullNameExceptions.BulkError = BulkError;
  function nop() {
  }
  function mirror(val) {
    return val;
  }
  function pureFunctionChain(f1, f2) {
    if (f1 == null || f1 === mirror)
      return f2;
    return function(val) {
      return f2(f1(val));
    };
  }
  function callBoth(on1, on2) {
    return function() {
      on1.apply(this, arguments);
      on2.apply(this, arguments);
    };
  }
  function hookCreatingChain(f1, f2) {
    if (f1 === nop)
      return f2;
    return function() {
      var res = f1.apply(this, arguments);
      if (res !== void 0)
        arguments[0] = res;
      var onsuccess = this.onsuccess, onerror = this.onerror;
      this.onsuccess = null;
      this.onerror = null;
      var res2 = f2.apply(this, arguments);
      if (onsuccess)
        this.onsuccess = this.onsuccess ? callBoth(onsuccess, this.onsuccess) : onsuccess;
      if (onerror)
        this.onerror = this.onerror ? callBoth(onerror, this.onerror) : onerror;
      return res2 !== void 0 ? res2 : res;
    };
  }
  function hookDeletingChain(f1, f2) {
    if (f1 === nop)
      return f2;
    return function() {
      f1.apply(this, arguments);
      var onsuccess = this.onsuccess, onerror = this.onerror;
      this.onsuccess = this.onerror = null;
      f2.apply(this, arguments);
      if (onsuccess)
        this.onsuccess = this.onsuccess ? callBoth(onsuccess, this.onsuccess) : onsuccess;
      if (onerror)
        this.onerror = this.onerror ? callBoth(onerror, this.onerror) : onerror;
    };
  }
  function hookUpdatingChain(f1, f2) {
    if (f1 === nop)
      return f2;
    return function() {
      var res = f1.apply(this, arguments);
      var modifications = arguments[0];
      extend2(modifications, res);
      var onsuccess = this.onsuccess, onerror = this.onerror;
      this.onsuccess = null;
      this.onerror = null;
      var res2 = f2.apply(this, arguments);
      if (onsuccess)
        this.onsuccess = this.onsuccess ? callBoth(onsuccess, this.onsuccess) : onsuccess;
      if (onerror)
        this.onerror = this.onerror ? callBoth(onerror, this.onerror) : onerror;
      return res === void 0 ? res2 === void 0 ? void 0 : res2 : extend2(res, res2);
    };
  }
  function reverseStoppableEventChain(f1, f2) {
    if (f1 === nop)
      return f2;
    return function() {
      if (f2.apply(this, arguments) === false)
        return false;
      return f1.apply(this, arguments);
    };
  }
  function promisableChain(f1, f2) {
    if (f1 === nop)
      return f2;
    return function() {
      var res = f1.apply(this, arguments);
      if (res && typeof res.then === "function") {
        var thiz = this, i2 = arguments.length, args = new Array(i2);
        while (i2--)
          args[i2] = arguments[i2];
        return res.then(function() {
          return f2.apply(thiz, args);
        });
      }
      return f2.apply(this, arguments);
    };
  }
  var debug = typeof location !== "undefined" && /^(http|https):\/\/(localhost|127\.0\.0\.1)/.test(location.href);
  function setDebug(value, filter) {
    debug = value;
  }
  var INTERNAL = {};
  var ZONE_ECHO_LIMIT = 100;
  var _a$1 = typeof Promise === "undefined" ? [] : (function() {
    var globalP = Promise.resolve();
    if (typeof crypto === "undefined" || !crypto.subtle)
      return [globalP, getProto(globalP), globalP];
    var nativeP = crypto.subtle.digest("SHA-512", new Uint8Array([0]));
    return [nativeP, getProto(nativeP), globalP];
  })();
  var resolvedNativePromise = _a$1[0];
  var nativePromiseProto = _a$1[1];
  var resolvedGlobalPromise = _a$1[2];
  var nativePromiseThen = nativePromiseProto && nativePromiseProto.then;
  var NativePromise = resolvedNativePromise && resolvedNativePromise.constructor;
  var patchGlobalPromise = !!resolvedGlobalPromise;
  function schedulePhysicalTick() {
    queueMicrotask(physicalTick);
  }
  var asap = function(callback, args) {
    microtickQueue.push([callback, args]);
    if (needsNewPhysicalTick) {
      schedulePhysicalTick();
      needsNewPhysicalTick = false;
    }
  };
  var isOutsideMicroTick = true;
  var needsNewPhysicalTick = true;
  var unhandledErrors = [];
  var rejectingErrors = [];
  var rejectionMapper = mirror;
  var globalPSD = {
    id: "global",
    global: true,
    ref: 0,
    unhandleds: [],
    onunhandled: nop,
    pgp: false,
    env: {},
    finalize: nop
  };
  var PSD = globalPSD;
  var microtickQueue = [];
  var numScheduledCalls = 0;
  var tickFinalizers = [];
  function DexiePromise(fn) {
    if (typeof this !== "object")
      throw new TypeError("Promises must be constructed via new");
    this._listeners = [];
    this._lib = false;
    var psd = this._PSD = PSD;
    if (typeof fn !== "function") {
      if (fn !== INTERNAL)
        throw new TypeError("Not a function");
      this._state = arguments[1];
      this._value = arguments[2];
      if (this._state === false)
        handleRejection(this, this._value);
      return;
    }
    this._state = null;
    this._value = null;
    ++psd.ref;
    executePromiseTask(this, fn);
  }
  var thenProp = {
    get: function() {
      var psd = PSD, microTaskId = totalEchoes;
      function then(onFulfilled, onRejected) {
        var _this = this;
        var possibleAwait = !psd.global && (psd !== PSD || microTaskId !== totalEchoes);
        var cleanup = possibleAwait && !decrementExpectedAwaits();
        var rv = new DexiePromise(function(resolve, reject) {
          propagateToListener(_this, new Listener(nativeAwaitCompatibleWrap(onFulfilled, psd, possibleAwait, cleanup), nativeAwaitCompatibleWrap(onRejected, psd, possibleAwait, cleanup), resolve, reject, psd));
        });
        if (this._consoleTask)
          rv._consoleTask = this._consoleTask;
        return rv;
      }
      then.prototype = INTERNAL;
      return then;
    },
    set: function(value) {
      setProp(this, "then", value && value.prototype === INTERNAL ? thenProp : {
        get: function() {
          return value;
        },
        set: thenProp.set
      });
    }
  };
  props(DexiePromise.prototype, {
    then: thenProp,
    _then: function(onFulfilled, onRejected) {
      propagateToListener(this, new Listener(null, null, onFulfilled, onRejected, PSD));
    },
    catch: function(onRejected) {
      if (arguments.length === 1)
        return this.then(null, onRejected);
      var type2 = arguments[0], handler = arguments[1];
      return typeof type2 === "function" ? this.then(null, function(err) {
        return err instanceof type2 ? handler(err) : PromiseReject(err);
      }) : this.then(null, function(err) {
        return err && err.name === type2 ? handler(err) : PromiseReject(err);
      });
    },
    finally: function(onFinally) {
      return this.then(function(value) {
        return DexiePromise.resolve(onFinally()).then(function() {
          return value;
        });
      }, function(err) {
        return DexiePromise.resolve(onFinally()).then(function() {
          return PromiseReject(err);
        });
      });
    },
    timeout: function(ms, msg) {
      var _this = this;
      return ms < Infinity ? new DexiePromise(function(resolve, reject) {
        var handle = setTimeout(function() {
          return reject(new exceptions.Timeout(msg));
        }, ms);
        _this.then(resolve, reject).finally(clearTimeout.bind(null, handle));
      }) : this;
    }
  });
  if (typeof Symbol !== "undefined" && Symbol.toStringTag)
    setProp(DexiePromise.prototype, Symbol.toStringTag, "Dexie.Promise");
  globalPSD.env = snapShot();
  function Listener(onFulfilled, onRejected, resolve, reject, zone) {
    this.onFulfilled = typeof onFulfilled === "function" ? onFulfilled : null;
    this.onRejected = typeof onRejected === "function" ? onRejected : null;
    this.resolve = resolve;
    this.reject = reject;
    this.psd = zone;
  }
  props(DexiePromise, {
    all: function() {
      var values = getArrayOf.apply(null, arguments).map(onPossibleParallellAsync);
      return new DexiePromise(function(resolve, reject) {
        if (values.length === 0)
          resolve([]);
        var remaining = values.length;
        values.forEach(function(a, i2) {
          return DexiePromise.resolve(a).then(function(x) {
            values[i2] = x;
            if (!--remaining)
              resolve(values);
          }, reject);
        });
      });
    },
    resolve: function(value) {
      if (value instanceof DexiePromise)
        return value;
      if (value && typeof value.then === "function")
        return new DexiePromise(function(resolve, reject) {
          value.then(resolve, reject);
        });
      var rv = new DexiePromise(INTERNAL, true, value);
      return rv;
    },
    reject: PromiseReject,
    race: function() {
      var values = getArrayOf.apply(null, arguments).map(onPossibleParallellAsync);
      return new DexiePromise(function(resolve, reject) {
        values.map(function(value) {
          return DexiePromise.resolve(value).then(resolve, reject);
        });
      });
    },
    PSD: {
      get: function() {
        return PSD;
      },
      set: function(value) {
        return PSD = value;
      }
    },
    totalEchoes: { get: function() {
      return totalEchoes;
    } },
    newPSD: newScope,
    usePSD,
    scheduler: {
      get: function() {
        return asap;
      },
      set: function(value) {
        asap = value;
      }
    },
    rejectionMapper: {
      get: function() {
        return rejectionMapper;
      },
      set: function(value) {
        rejectionMapper = value;
      }
    },
    follow: function(fn, zoneProps) {
      return new DexiePromise(function(resolve, reject) {
        return newScope(function(resolve2, reject2) {
          var psd = PSD;
          psd.unhandleds = [];
          psd.onunhandled = reject2;
          psd.finalize = callBoth(function() {
            var _this = this;
            run_at_end_of_this_or_next_physical_tick(function() {
              _this.unhandleds.length === 0 ? resolve2() : reject2(_this.unhandleds[0]);
            });
          }, psd.finalize);
          fn();
        }, zoneProps, resolve, reject);
      });
    }
  });
  if (NativePromise) {
    if (NativePromise.allSettled)
      setProp(DexiePromise, "allSettled", function() {
        var possiblePromises = getArrayOf.apply(null, arguments).map(onPossibleParallellAsync);
        return new DexiePromise(function(resolve) {
          if (possiblePromises.length === 0)
            resolve([]);
          var remaining = possiblePromises.length;
          var results = new Array(remaining);
          possiblePromises.forEach(function(p, i2) {
            return DexiePromise.resolve(p).then(function(value) {
              return results[i2] = { status: "fulfilled", value };
            }, function(reason) {
              return results[i2] = { status: "rejected", reason };
            }).then(function() {
              return --remaining || resolve(results);
            });
          });
        });
      });
    if (NativePromise.any && typeof AggregateError !== "undefined")
      setProp(DexiePromise, "any", function() {
        var possiblePromises = getArrayOf.apply(null, arguments).map(onPossibleParallellAsync);
        return new DexiePromise(function(resolve, reject) {
          if (possiblePromises.length === 0)
            reject(new AggregateError([]));
          var remaining = possiblePromises.length;
          var failures = new Array(remaining);
          possiblePromises.forEach(function(p, i2) {
            return DexiePromise.resolve(p).then(function(value) {
              return resolve(value);
            }, function(failure2) {
              failures[i2] = failure2;
              if (!--remaining)
                reject(new AggregateError(failures));
            });
          });
        });
      });
    if (NativePromise.withResolvers)
      DexiePromise.withResolvers = NativePromise.withResolvers;
  }
  function executePromiseTask(promise, fn) {
    try {
      fn(function(value) {
        if (promise._state !== null)
          return;
        if (value === promise)
          throw new TypeError("A promise cannot be resolved with itself.");
        var shouldExecuteTick = promise._lib && beginMicroTickScope();
        if (value && typeof value.then === "function") {
          executePromiseTask(promise, function(resolve, reject) {
            value instanceof DexiePromise ? value._then(resolve, reject) : value.then(resolve, reject);
          });
        } else {
          promise._state = true;
          promise._value = value;
          propagateAllListeners(promise);
        }
        if (shouldExecuteTick)
          endMicroTickScope();
      }, handleRejection.bind(null, promise));
    } catch (ex) {
      handleRejection(promise, ex);
    }
  }
  function handleRejection(promise, reason) {
    rejectingErrors.push(reason);
    if (promise._state !== null)
      return;
    var shouldExecuteTick = promise._lib && beginMicroTickScope();
    reason = rejectionMapper(reason);
    promise._state = false;
    promise._value = reason;
    addPossiblyUnhandledError(promise);
    propagateAllListeners(promise);
    if (shouldExecuteTick)
      endMicroTickScope();
  }
  function propagateAllListeners(promise) {
    var listeners = promise._listeners;
    promise._listeners = [];
    for (var i2 = 0, len = listeners.length; i2 < len; ++i2) {
      propagateToListener(promise, listeners[i2]);
    }
    var psd = promise._PSD;
    --psd.ref || psd.finalize();
    if (numScheduledCalls === 0) {
      ++numScheduledCalls;
      asap(function() {
        if (--numScheduledCalls === 0)
          finalizePhysicalTick();
      }, []);
    }
  }
  function propagateToListener(promise, listener) {
    if (promise._state === null) {
      promise._listeners.push(listener);
      return;
    }
    var cb = promise._state ? listener.onFulfilled : listener.onRejected;
    if (cb === null) {
      return (promise._state ? listener.resolve : listener.reject)(promise._value);
    }
    ++listener.psd.ref;
    ++numScheduledCalls;
    asap(callListener, [cb, promise, listener]);
  }
  function callListener(cb, promise, listener) {
    try {
      var ret, value = promise._value;
      if (!promise._state && rejectingErrors.length)
        rejectingErrors = [];
      ret = debug && promise._consoleTask ? promise._consoleTask.run(function() {
        return cb(value);
      }) : cb(value);
      if (!promise._state && rejectingErrors.indexOf(value) === -1) {
        markErrorAsHandled(promise);
      }
      listener.resolve(ret);
    } catch (e) {
      listener.reject(e);
    } finally {
      if (--numScheduledCalls === 0)
        finalizePhysicalTick();
      --listener.psd.ref || listener.psd.finalize();
    }
  }
  function physicalTick() {
    usePSD(globalPSD, function() {
      beginMicroTickScope() && endMicroTickScope();
    });
  }
  function beginMicroTickScope() {
    var wasRootExec = isOutsideMicroTick;
    isOutsideMicroTick = false;
    needsNewPhysicalTick = false;
    return wasRootExec;
  }
  function endMicroTickScope() {
    var callbacks, i2, l;
    do {
      while (microtickQueue.length > 0) {
        callbacks = microtickQueue;
        microtickQueue = [];
        l = callbacks.length;
        for (i2 = 0; i2 < l; ++i2) {
          var item = callbacks[i2];
          item[0].apply(null, item[1]);
        }
      }
    } while (microtickQueue.length > 0);
    isOutsideMicroTick = true;
    needsNewPhysicalTick = true;
  }
  function finalizePhysicalTick() {
    var unhandledErrs = unhandledErrors;
    unhandledErrors = [];
    unhandledErrs.forEach(function(p) {
      p._PSD.onunhandled.call(null, p._value, p);
    });
    var finalizers = tickFinalizers.slice(0);
    var i2 = finalizers.length;
    while (i2)
      finalizers[--i2]();
  }
  function run_at_end_of_this_or_next_physical_tick(fn) {
    function finalizer() {
      fn();
      tickFinalizers.splice(tickFinalizers.indexOf(finalizer), 1);
    }
    tickFinalizers.push(finalizer);
    ++numScheduledCalls;
    asap(function() {
      if (--numScheduledCalls === 0)
        finalizePhysicalTick();
    }, []);
  }
  function addPossiblyUnhandledError(promise) {
    if (!unhandledErrors.some(function(p) {
      return p._value === promise._value;
    }))
      unhandledErrors.push(promise);
  }
  function markErrorAsHandled(promise) {
    var i2 = unhandledErrors.length;
    while (i2)
      if (unhandledErrors[--i2]._value === promise._value) {
        unhandledErrors.splice(i2, 1);
        return;
      }
  }
  function PromiseReject(reason) {
    return new DexiePromise(INTERNAL, false, reason);
  }
  function wrap(fn, errorCatcher) {
    var psd = PSD;
    return function() {
      var wasRootExec = beginMicroTickScope(), outerScope = PSD;
      try {
        switchToZone(psd, true);
        return fn.apply(this, arguments);
      } catch (e) {
        errorCatcher && errorCatcher(e);
      } finally {
        switchToZone(outerScope, false);
        if (wasRootExec)
          endMicroTickScope();
      }
    };
  }
  var task = { awaits: 0, echoes: 0, id: 0 };
  var taskCounter = 0;
  var zoneStack = [];
  var zoneEchoes = 0;
  var totalEchoes = 0;
  var zone_id_counter = 0;
  function newScope(fn, props2, a1, a2) {
    var parent = PSD, psd = Object.create(parent);
    psd.parent = parent;
    psd.ref = 0;
    psd.global = false;
    psd.id = ++zone_id_counter;
    globalPSD.env;
    psd.env = patchGlobalPromise ? {
      Promise: DexiePromise,
      PromiseProp: {
        value: DexiePromise,
        configurable: true,
        writable: true
      },
      all: DexiePromise.all,
      race: DexiePromise.race,
      allSettled: DexiePromise.allSettled,
      any: DexiePromise.any,
      resolve: DexiePromise.resolve,
      reject: DexiePromise.reject
    } : {};
    if (props2)
      extend2(psd, props2);
    ++parent.ref;
    psd.finalize = function() {
      --this.parent.ref || this.parent.finalize();
    };
    var rv = usePSD(psd, fn, a1, a2);
    if (psd.ref === 0)
      psd.finalize();
    return rv;
  }
  function incrementExpectedAwaits() {
    if (!task.id)
      task.id = ++taskCounter;
    ++task.awaits;
    task.echoes += ZONE_ECHO_LIMIT;
    return task.id;
  }
  function decrementExpectedAwaits() {
    if (!task.awaits)
      return false;
    if (--task.awaits === 0)
      task.id = 0;
    task.echoes = task.awaits * ZONE_ECHO_LIMIT;
    return true;
  }
  if (("" + nativePromiseThen).indexOf("[native code]") === -1) {
    incrementExpectedAwaits = decrementExpectedAwaits = nop;
  }
  function onPossibleParallellAsync(possiblePromise) {
    if (task.echoes && possiblePromise && possiblePromise.constructor === NativePromise) {
      incrementExpectedAwaits();
      return possiblePromise.then(function(x) {
        decrementExpectedAwaits();
        return x;
      }, function(e) {
        decrementExpectedAwaits();
        return rejection(e);
      });
    }
    return possiblePromise;
  }
  function zoneEnterEcho(targetZone) {
    ++totalEchoes;
    if (!task.echoes || --task.echoes === 0) {
      task.echoes = task.awaits = task.id = 0;
    }
    zoneStack.push(PSD);
    switchToZone(targetZone, true);
  }
  function zoneLeaveEcho() {
    var zone = zoneStack[zoneStack.length - 1];
    zoneStack.pop();
    switchToZone(zone, false);
  }
  function switchToZone(targetZone, bEnteringZone) {
    var currentZone = PSD;
    if (bEnteringZone ? task.echoes && (!zoneEchoes++ || targetZone !== PSD) : zoneEchoes && (!--zoneEchoes || targetZone !== PSD)) {
      queueMicrotask(bEnteringZone ? zoneEnterEcho.bind(null, targetZone) : zoneLeaveEcho);
    }
    if (targetZone === PSD)
      return;
    PSD = targetZone;
    if (currentZone === globalPSD)
      globalPSD.env = snapShot();
    if (patchGlobalPromise) {
      var GlobalPromise = globalPSD.env.Promise;
      var targetEnv = targetZone.env;
      if (currentZone.global || targetZone.global) {
        Object.defineProperty(_global, "Promise", targetEnv.PromiseProp);
        GlobalPromise.all = targetEnv.all;
        GlobalPromise.race = targetEnv.race;
        GlobalPromise.resolve = targetEnv.resolve;
        GlobalPromise.reject = targetEnv.reject;
        if (targetEnv.allSettled)
          GlobalPromise.allSettled = targetEnv.allSettled;
        if (targetEnv.any)
          GlobalPromise.any = targetEnv.any;
      }
    }
  }
  function snapShot() {
    var GlobalPromise = _global.Promise;
    return patchGlobalPromise ? {
      Promise: GlobalPromise,
      PromiseProp: Object.getOwnPropertyDescriptor(_global, "Promise"),
      all: GlobalPromise.all,
      race: GlobalPromise.race,
      allSettled: GlobalPromise.allSettled,
      any: GlobalPromise.any,
      resolve: GlobalPromise.resolve,
      reject: GlobalPromise.reject
    } : {};
  }
  function usePSD(psd, fn, a1, a2, a3) {
    var outerScope = PSD;
    try {
      switchToZone(psd, true);
      return fn(a1, a2, a3);
    } finally {
      switchToZone(outerScope, false);
    }
  }
  function nativeAwaitCompatibleWrap(fn, zone, possibleAwait, cleanup) {
    return typeof fn !== "function" ? fn : function() {
      var outerZone = PSD;
      if (possibleAwait)
        incrementExpectedAwaits();
      switchToZone(zone, true);
      try {
        return fn.apply(this, arguments);
      } finally {
        switchToZone(outerZone, false);
        if (cleanup)
          queueMicrotask(decrementExpectedAwaits);
      }
    };
  }
  function execInGlobalContext(cb) {
    if (Promise === NativePromise && task.echoes === 0) {
      if (zoneEchoes === 0) {
        cb();
      } else {
        enqueueNativeMicroTask(cb);
      }
    } else {
      setTimeout(cb, 0);
    }
  }
  var rejection = DexiePromise.reject;
  function tempTransaction(db, mode, storeNames, fn) {
    if (!db.idbdb || !db._state.openComplete && !PSD.letThrough && !db._vip) {
      if (db._state.openComplete) {
        return rejection(new exceptions.DatabaseClosed(db._state.dbOpenError));
      }
      if (!db._state.isBeingOpened) {
        if (!db._state.autoOpen)
          return rejection(new exceptions.DatabaseClosed());
        db.open().catch(nop);
      }
      return db._state.dbReadyPromise.then(function() {
        return tempTransaction(db, mode, storeNames, fn);
      });
    } else {
      var trans = db._createTransaction(mode, storeNames, db._dbSchema);
      try {
        trans.create();
        db._state.PR1398_maxLoop = 3;
      } catch (ex) {
        if (ex.name === errnames.InvalidState && db.isOpen() && --db._state.PR1398_maxLoop > 0) {
          console.warn("Dexie: Need to reopen db");
          db.close({ disableAutoOpen: false });
          return db.open().then(function() {
            return tempTransaction(db, mode, storeNames, fn);
          });
        }
        return rejection(ex);
      }
      return trans._promise(mode, function(resolve, reject) {
        return newScope(function() {
          PSD.trans = trans;
          return fn(resolve, reject, trans);
        });
      }).then(function(result) {
        if (mode === "readwrite")
          try {
            trans.idbtrans.commit();
          } catch (_a4) {
          }
        return mode === "readonly" ? result : trans._completion.then(function() {
          return result;
        });
      });
    }
  }
  var DEXIE_VERSION = "4.4.7";
  var maxString = String.fromCharCode(65535);
  var minKey = -Infinity;
  var INVALID_KEY_ARGUMENT = "Invalid key provided. Keys must be of type string, number, Date or Array<string | number | Date>.";
  var STRING_EXPECTED = "String expected.";
  var DEFAULT_MAX_CONNECTIONS = 1e3;
  var DBNAMES_DB = "__dbnames";
  var READONLY = "readonly";
  var READWRITE = "readwrite";
  function combine(filter1, filter2) {
    return filter1 ? filter2 ? function() {
      return filter1.apply(this, arguments) && filter2.apply(this, arguments);
    } : filter1 : filter2;
  }
  var AnyRange = {
    type: 3,
    lower: -Infinity,
    lowerOpen: false,
    upper: [[]],
    upperOpen: false
  };
  function workaroundForUndefinedPrimKey(keyPath) {
    return typeof keyPath === "string" && !/\./.test(keyPath) ? function(obj) {
      if (obj[keyPath] === void 0 && keyPath in obj) {
        obj = deepClone(obj);
        delete obj[keyPath];
      }
      return obj;
    } : function(obj) {
      return obj;
    };
  }
  function Entity() {
    throw exceptions.Type("Entity instances must never be new:ed. Instances are generated by the framework bypassing the constructor.");
  }
  function cmp(a, b) {
    try {
      var ta = type(a);
      var tb = type(b);
      if (ta !== tb) {
        if (ta === "Array")
          return 1;
        if (tb === "Array")
          return -1;
        if (ta === "binary")
          return 1;
        if (tb === "binary")
          return -1;
        if (ta === "string")
          return 1;
        if (tb === "string")
          return -1;
        if (ta === "Date")
          return 1;
        if (tb !== "Date")
          return NaN;
        return -1;
      }
      switch (ta) {
        case "number":
        case "Date":
        case "string":
          return a > b ? 1 : a < b ? -1 : 0;
        case "binary": {
          return compareUint8Arrays(getUint8Array(a), getUint8Array(b));
        }
        case "Array":
          return compareArrays(a, b);
      }
    } catch (_a4) {
    }
    return NaN;
  }
  function compareArrays(a, b) {
    var al = a.length;
    var bl = b.length;
    var l = al < bl ? al : bl;
    for (var i2 = 0; i2 < l; ++i2) {
      var res = cmp(a[i2], b[i2]);
      if (res !== 0)
        return res;
    }
    return al === bl ? 0 : al < bl ? -1 : 1;
  }
  function compareUint8Arrays(a, b) {
    var al = a.length;
    var bl = b.length;
    var l = al < bl ? al : bl;
    for (var i2 = 0; i2 < l; ++i2) {
      if (a[i2] !== b[i2])
        return a[i2] < b[i2] ? -1 : 1;
    }
    return al === bl ? 0 : al < bl ? -1 : 1;
  }
  function type(x) {
    var t = typeof x;
    if (t !== "object")
      return t;
    if (ArrayBuffer.isView(x))
      return "binary";
    var tsTag = toStringTag(x);
    return tsTag === "ArrayBuffer" ? "binary" : tsTag;
  }
  function getUint8Array(a) {
    if (a instanceof Uint8Array)
      return a;
    if (ArrayBuffer.isView(a))
      return new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    return new Uint8Array(a);
  }
  function builtInDeletionTrigger(table, keys2, res) {
    var yProps = table.schema.yProps;
    if (!yProps)
      return res;
    if (keys2 && res.numFailures > 0)
      keys2 = keys2.filter(function(_, i2) {
        return !res.failures[i2];
      });
    return Promise.all(yProps.map(function(_a4) {
      var updatesTable = _a4.updatesTable;
      return keys2 ? table.db.table(updatesTable).where("k").anyOf(keys2).delete() : table.db.table(updatesTable).clear();
    })).then(function() {
      return res;
    });
  }
  var PropModification = (function() {
    function PropModification2(spec) {
      this["@@propmod"] = spec;
    }
    PropModification2.prototype.execute = function(value) {
      var _a4;
      var spec = this["@@propmod"];
      if (spec.add !== void 0) {
        var term = spec.add;
        if (isArray2(term)) {
          return __spreadArray(__spreadArray([], isArray2(value) ? value : [], true), term, true).sort();
        }
        if (typeof term === "number")
          return (Number(value) || 0) + term;
        if (typeof term === "bigint") {
          try {
            return BigInt(value) + term;
          } catch (_b) {
            return BigInt(0) + term;
          }
        }
        throw new TypeError("Invalid term ".concat(term));
      }
      if (spec.remove !== void 0) {
        var subtrahend_1 = spec.remove;
        if (isArray2(subtrahend_1)) {
          return isArray2(value) ? value.filter(function(item) {
            return !subtrahend_1.includes(item);
          }).sort() : [];
        }
        if (typeof subtrahend_1 === "number")
          return Number(value) - subtrahend_1;
        if (typeof subtrahend_1 === "bigint") {
          try {
            return BigInt(value) - subtrahend_1;
          } catch (_c) {
            return BigInt(0) - subtrahend_1;
          }
        }
        throw new TypeError("Invalid subtrahend ".concat(subtrahend_1));
      }
      var prefixToReplace = (_a4 = spec.replacePrefix) === null || _a4 === void 0 ? void 0 : _a4[0];
      if (prefixToReplace && typeof value === "string" && value.startsWith(prefixToReplace)) {
        return spec.replacePrefix[1] + value.substring(prefixToReplace.length);
      }
      return value;
    };
    return PropModification2;
  })();
  function applyUpdateSpec(obj, changes) {
    var keyPaths = keys(changes);
    var numKeys2 = keyPaths.length;
    var anythingModified = false;
    for (var i2 = 0; i2 < numKeys2; ++i2) {
      var keyPath = keyPaths[i2];
      var value = changes[keyPath];
      var origValue = getByKeyPath(obj, keyPath);
      if (value instanceof PropModification) {
        setByKeyPath(obj, keyPath, value.execute(origValue));
        anythingModified = true;
      } else if (origValue !== value) {
        setByKeyPath(obj, keyPath, value);
        anythingModified = true;
      }
    }
    return anythingModified;
  }
  var Table = (function() {
    function Table2() {
    }
    Table2.prototype._trans = function(mode, fn, writeLocked) {
      var trans = this._tx || PSD.trans;
      var tableName = this.name;
      var task2 = debug && typeof console !== "undefined" && console.createTask && console.createTask("Dexie: ".concat(mode === "readonly" ? "read" : "write", " ").concat(this.name));
      function checkTableInTransaction(resolve, reject, trans2) {
        if (!trans2.schema[tableName])
          throw new exceptions.NotFound("Table " + tableName + " not part of transaction");
        return fn(trans2.idbtrans, trans2);
      }
      var wasRootExec = beginMicroTickScope();
      try {
        var p = trans && trans.db._novip === this.db._novip ? trans === PSD.trans ? trans._promise(mode, checkTableInTransaction, writeLocked) : newScope(function() {
          return trans._promise(mode, checkTableInTransaction, writeLocked);
        }, { trans, transless: PSD.transless || PSD }) : tempTransaction(this.db, mode, [this.name], checkTableInTransaction);
        if (task2) {
          p._consoleTask = task2;
          p = p.catch(function(err) {
            console.trace(err);
            return rejection(err);
          });
        }
        return p;
      } finally {
        if (wasRootExec)
          endMicroTickScope();
      }
    };
    Table2.prototype.get = function(keyOrCrit, cb) {
      var _this = this;
      if (keyOrCrit && keyOrCrit.constructor === Object)
        return this.where(keyOrCrit).first(cb);
      if (keyOrCrit == null)
        return rejection(new exceptions.Type("Invalid argument to Table.get()"));
      return this._trans("readonly", function(trans) {
        return _this.core.get({ trans, key: keyOrCrit }).then(function(res) {
          return _this.hook.reading.fire(res);
        });
      }).then(cb);
    };
    Table2.prototype.where = function(indexOrCrit) {
      if (typeof indexOrCrit === "string")
        return new this.db.WhereClause(this, indexOrCrit);
      if (isArray2(indexOrCrit))
        return new this.db.WhereClause(this, "[".concat(indexOrCrit.join("+"), "]"));
      var keyPaths = keys(indexOrCrit);
      if (keyPaths.length === 1)
        return this.where(keyPaths[0]).equals(indexOrCrit[keyPaths[0]]);
      var compoundIndex = this.schema.indexes.concat(this.schema.primKey).filter(function(ix) {
        if (ix.compound && keyPaths.every(function(keyPath) {
          return ix.keyPath.indexOf(keyPath) >= 0;
        })) {
          for (var i2 = 0; i2 < keyPaths.length; ++i2) {
            if (keyPaths.indexOf(ix.keyPath[i2]) === -1)
              return false;
          }
          return true;
        }
        return false;
      }).sort(function(a, b) {
        return a.keyPath.length - b.keyPath.length;
      })[0];
      if (compoundIndex && this.db._maxKey !== maxString) {
        var keyPathsInValidOrder = compoundIndex.keyPath.slice(0, keyPaths.length);
        return this.where(keyPathsInValidOrder).equals(keyPathsInValidOrder.map(function(kp) {
          return indexOrCrit[kp];
        }));
      }
      if (!compoundIndex && debug)
        console.warn("The query ".concat(JSON.stringify(indexOrCrit), " on ").concat(this.name, " would benefit from a ") + "compound index [".concat(keyPaths.join("+"), "]"));
      var idxByName = this.schema.idxByName;
      function equals(a, b) {
        return cmp(a, b) === 0;
      }
      var _a4 = keyPaths.reduce(function(_a5, keyPath) {
        var prevIndex = _a5[0], prevFilterFn = _a5[1];
        var index = idxByName[keyPath];
        var value = indexOrCrit[keyPath];
        return [
          prevIndex || index,
          prevIndex || !index ? combine(prevFilterFn, index && index.multi ? function(x) {
            var prop = getByKeyPath(x, keyPath);
            return isArray2(prop) && prop.some(function(item) {
              return equals(value, item);
            });
          } : function(x) {
            return equals(value, getByKeyPath(x, keyPath));
          }) : prevFilterFn
        ];
      }, [null, null]), idx = _a4[0], filterFunction = _a4[1];
      return idx ? this.where(idx.name).equals(indexOrCrit[idx.keyPath]).filter(filterFunction) : compoundIndex ? this.filter(filterFunction) : this.where(keyPaths).equals("");
    };
    Table2.prototype.filter = function(filterFunction) {
      return this.toCollection().and(filterFunction);
    };
    Table2.prototype.count = function(thenShortcut) {
      return this.toCollection().count(thenShortcut);
    };
    Table2.prototype.offset = function(offset) {
      return this.toCollection().offset(offset);
    };
    Table2.prototype.limit = function(numRows) {
      return this.toCollection().limit(numRows);
    };
    Table2.prototype.each = function(callback) {
      return this.toCollection().each(callback);
    };
    Table2.prototype.toArray = function(thenShortcut) {
      return this.toCollection().toArray(thenShortcut);
    };
    Table2.prototype.toCollection = function() {
      return new this.db.Collection(new this.db.WhereClause(this));
    };
    Table2.prototype.orderBy = function(index) {
      return new this.db.Collection(new this.db.WhereClause(this, isArray2(index) ? "[".concat(index.join("+"), "]") : index));
    };
    Table2.prototype.reverse = function() {
      return this.toCollection().reverse();
    };
    Table2.prototype.mapToClass = function(constructor) {
      var _a4 = this, db = _a4.db, tableName = _a4.name;
      this.schema.mappedClass = constructor;
      if (constructor.prototype instanceof Entity) {
        constructor = (function(_super) {
          __extends(class_1, _super);
          function class_1() {
            return _super !== null && _super.apply(this, arguments) || this;
          }
          Object.defineProperty(class_1.prototype, "db", {
            get: function() {
              return db;
            },
            enumerable: false,
            configurable: true
          });
          class_1.prototype.table = function() {
            return tableName;
          };
          return class_1;
        })(constructor);
      }
      var inheritedProps = /* @__PURE__ */ new Set();
      for (var proto = constructor.prototype; proto; proto = getProto(proto)) {
        Object.getOwnPropertyNames(proto).forEach(function(propName) {
          return inheritedProps.add(propName);
        });
      }
      var readHook = function(obj) {
        if (!obj)
          return obj;
        var res = Object.create(constructor.prototype);
        for (var m in obj)
          if (!inheritedProps.has(m))
            try {
              res[m] = obj[m];
            } catch (_) {
            }
        return res;
      };
      if (this.schema.readHook) {
        this.hook.reading.unsubscribe(this.schema.readHook);
      }
      this.schema.readHook = readHook;
      this.hook("reading", readHook);
      return constructor;
    };
    Table2.prototype.defineClass = function() {
      function Class2(content) {
        extend2(this, content);
      }
      return this.mapToClass(Class2);
    };
    Table2.prototype.add = function(obj, key) {
      var _this = this;
      var _a4 = this.schema.primKey, auto = _a4.auto, keyPath = _a4.keyPath;
      var objToAdd = obj;
      if (keyPath && auto) {
        objToAdd = workaroundForUndefinedPrimKey(keyPath)(obj);
      }
      return this._trans("readwrite", function(trans) {
        return _this.core.mutate({
          trans,
          type: "add",
          keys: key != null ? [key] : null,
          values: [objToAdd]
        });
      }).then(function(res) {
        return res.numFailures ? DexiePromise.reject(res.failures[0]) : res.lastResult;
      }).then(function(lastResult) {
        if (keyPath) {
          try {
            setByKeyPath(obj, keyPath, lastResult);
          } catch (_) {
          }
        }
        return lastResult;
      });
    };
    Table2.prototype.upsert = function(key, modifications) {
      var _this = this;
      var keyPath = this.schema.primKey.keyPath;
      return this._trans("readwrite", function(trans) {
        return _this.core.get({ trans, key }).then(function(existing) {
          var obj = existing !== null && existing !== void 0 ? existing : {};
          applyUpdateSpec(obj, modifications);
          if (keyPath)
            setByKeyPath(obj, keyPath, key);
          return _this.core.mutate({
            trans,
            type: "put",
            values: [obj],
            keys: [key],
            upsert: true,
            updates: { keys: [key], changeSpecs: [modifications] }
          }).then(function(res) {
            return res.numFailures ? DexiePromise.reject(res.failures[0]) : !!existing;
          });
        });
      });
    };
    Table2.prototype.update = function(keyOrObject, modifications) {
      if (typeof keyOrObject === "object" && !isArray2(keyOrObject)) {
        var key = getByKeyPath(keyOrObject, this.schema.primKey.keyPath);
        if (key === void 0)
          return rejection(new exceptions.InvalidArgument("Given object does not contain its primary key"));
        return this.where(":id").equals(key).modify(modifications);
      } else {
        return this.where(":id").equals(keyOrObject).modify(modifications);
      }
    };
    Table2.prototype.put = function(obj, key) {
      var _this = this;
      var _a4 = this.schema.primKey, auto = _a4.auto, keyPath = _a4.keyPath;
      var objToAdd = obj;
      if (keyPath && auto) {
        objToAdd = workaroundForUndefinedPrimKey(keyPath)(obj);
      }
      return this._trans("readwrite", function(trans) {
        return _this.core.mutate({
          trans,
          type: "put",
          values: [objToAdd],
          keys: key != null ? [key] : null
        });
      }).then(function(res) {
        return res.numFailures ? DexiePromise.reject(res.failures[0]) : res.lastResult;
      }).then(function(lastResult) {
        if (keyPath) {
          try {
            setByKeyPath(obj, keyPath, lastResult);
          } catch (_) {
          }
        }
        return lastResult;
      });
    };
    Table2.prototype.delete = function(key) {
      var _this = this;
      return this._trans("readwrite", function(trans) {
        return _this.core.mutate({ trans, type: "delete", keys: [key] }).then(function(res) {
          return builtInDeletionTrigger(_this, [key], res);
        }).then(function(res) {
          return res.numFailures ? DexiePromise.reject(res.failures[0]) : void 0;
        });
      });
    };
    Table2.prototype.clear = function() {
      var _this = this;
      return this._trans("readwrite", function(trans) {
        return _this.core.mutate({ trans, type: "deleteRange", range: AnyRange }).then(function(res) {
          return builtInDeletionTrigger(_this, null, res);
        });
      }).then(function(res) {
        return res.numFailures ? DexiePromise.reject(res.failures[0]) : void 0;
      });
    };
    Table2.prototype.bulkGet = function(keys2) {
      var _this = this;
      return this._trans("readonly", function(trans) {
        return _this.core.getMany({
          keys: keys2,
          trans
        }).then(function(result) {
          return result.map(function(res) {
            return _this.hook.reading.fire(res);
          });
        });
      });
    };
    Table2.prototype.bulkAdd = function(objects, keysOrOptions, options3) {
      var _this = this;
      var keys2 = Array.isArray(keysOrOptions) ? keysOrOptions : void 0;
      options3 = options3 || (keys2 ? void 0 : keysOrOptions);
      var wantResults = options3 ? options3.allKeys : void 0;
      return this._trans("readwrite", function(trans) {
        var _a4 = _this.schema.primKey, auto = _a4.auto, keyPath = _a4.keyPath;
        if (keyPath && keys2)
          throw new exceptions.InvalidArgument("bulkAdd(): keys argument invalid on tables with inbound keys");
        if (keys2 && keys2.length !== objects.length)
          throw new exceptions.InvalidArgument("Arguments objects and keys must have the same length");
        var numObjects = objects.length;
        var objectsToAdd = keyPath && auto ? objects.map(workaroundForUndefinedPrimKey(keyPath)) : objects;
        return _this.core.mutate({
          trans,
          type: "add",
          keys: keys2,
          values: objectsToAdd,
          wantResults
        }).then(function(_a5) {
          var numFailures = _a5.numFailures, results = _a5.results, lastResult = _a5.lastResult, failures = _a5.failures;
          var result = wantResults ? results : lastResult;
          if (numFailures === 0)
            return result;
          throw new BulkError("".concat(_this.name, ".bulkAdd(): ").concat(numFailures, " of ").concat(numObjects, " operations failed"), failures);
        });
      });
    };
    Table2.prototype.bulkPut = function(objects, keysOrOptions, options3) {
      var _this = this;
      var keys2 = Array.isArray(keysOrOptions) ? keysOrOptions : void 0;
      options3 = options3 || (keys2 ? void 0 : keysOrOptions);
      var wantResults = options3 ? options3.allKeys : void 0;
      return this._trans("readwrite", function(trans) {
        var _a4 = _this.schema.primKey, auto = _a4.auto, keyPath = _a4.keyPath;
        if (keyPath && keys2)
          throw new exceptions.InvalidArgument("bulkPut(): keys argument invalid on tables with inbound keys");
        if (keys2 && keys2.length !== objects.length)
          throw new exceptions.InvalidArgument("Arguments objects and keys must have the same length");
        var numObjects = objects.length;
        var objectsToPut = keyPath && auto ? objects.map(workaroundForUndefinedPrimKey(keyPath)) : objects;
        return _this.core.mutate({
          trans,
          type: "put",
          keys: keys2,
          values: objectsToPut,
          wantResults
        }).then(function(_a5) {
          var numFailures = _a5.numFailures, results = _a5.results, lastResult = _a5.lastResult, failures = _a5.failures;
          var result = wantResults ? results : lastResult;
          if (numFailures === 0)
            return result;
          throw new BulkError("".concat(_this.name, ".bulkPut(): ").concat(numFailures, " of ").concat(numObjects, " operations failed"), failures);
        });
      });
    };
    Table2.prototype.bulkUpdate = function(keysAndChanges) {
      var _this = this;
      var keys2 = keysAndChanges.map(function(entry) {
        return entry.key;
      });
      var changeSpecs = keysAndChanges.map(function(entry) {
        return entry.changes;
      });
      var offsetMap = [];
      return this._trans("readwrite", function(trans) {
        var coreTable = _this.core;
        return coreTable.getMany({ trans, keys: keys2, cache: "clone" }).then(function(objs) {
          var _a4 = coreTable.schema.primaryKey, outbound = _a4.outbound, extractKey = _a4.extractKey;
          var resultKeys = [];
          var resultObjs = [];
          keysAndChanges.forEach(function(_a5, idx) {
            var key = _a5.key, changes = _a5.changes;
            var obj = objs[idx];
            if (obj) {
              for (var _i = 0, _b = Object.keys(changes); _i < _b.length; _i++) {
                var keyPath = _b[_i];
                setByKeyPath(obj, keyPath, changes[keyPath]);
              }
              if (!outbound && cmp(extractKey(obj), key) !== 0) {
                throw new exceptions.Constraint("Cannot update primary key in bulkUpdate()");
              }
              offsetMap.push(idx);
              resultKeys.push(key);
              resultObjs.push(obj);
            }
          });
          var numEntries = resultKeys.length;
          return coreTable.mutate({
            trans,
            type: "put",
            keys: resultKeys,
            values: resultObjs,
            updates: {
              keys: keys2,
              changeSpecs
            }
          }).then(function(_a5) {
            var numFailures = _a5.numFailures, failures = _a5.failures;
            if (numFailures === 0)
              return numEntries;
            for (var _i = 0, _b = Object.keys(failures); _i < _b.length; _i++) {
              var offset = _b[_i];
              var mappedOffset = offsetMap[Number(offset)];
              if (mappedOffset != null) {
                var failure2 = failures[offset];
                delete failures[offset];
                failures[mappedOffset] = failure2;
              }
            }
            throw new BulkError("".concat(_this.name, ".bulkUpdate(): ").concat(numFailures, " of ").concat(numEntries, " operations failed"), failures);
          });
        });
      });
    };
    Table2.prototype.bulkDelete = function(keys2) {
      var _this = this;
      var numKeys2 = keys2.length;
      return this._trans("readwrite", function(trans) {
        return _this.core.mutate({ trans, type: "delete", keys: keys2 }).then(function(res) {
          return builtInDeletionTrigger(_this, keys2, res);
        });
      }).then(function(_a4) {
        var numFailures = _a4.numFailures, lastResult = _a4.lastResult, failures = _a4.failures;
        if (numFailures === 0)
          return lastResult;
        throw new BulkError("".concat(_this.name, ".bulkDelete(): ").concat(numFailures, " of ").concat(numKeys2, " operations failed"), failures);
      });
    };
    return Table2;
  })();
  function Events(ctx) {
    var evs = {};
    var rv = function(eventName, subscriber) {
      if (subscriber) {
        var i3 = arguments.length, args = new Array(i3 - 1);
        while (--i3)
          args[i3 - 1] = arguments[i3];
        evs[eventName].subscribe.apply(null, args);
        return ctx;
      } else if (typeof eventName === "string") {
        return evs[eventName];
      }
    };
    rv.addEventType = add;
    for (var i2 = 1, l = arguments.length; i2 < l; ++i2) {
      add(arguments[i2]);
    }
    return rv;
    function add(eventName, chainFunction, defaultFunction) {
      if (typeof eventName === "object")
        return addConfiguredEvents(eventName);
      if (!chainFunction)
        chainFunction = reverseStoppableEventChain;
      if (!defaultFunction)
        defaultFunction = nop;
      var context = {
        subscribers: [],
        fire: defaultFunction,
        subscribe: function(cb) {
          if (context.subscribers.indexOf(cb) === -1) {
            context.subscribers.push(cb);
            context.fire = chainFunction(context.fire, cb);
          }
        },
        unsubscribe: function(cb) {
          context.subscribers = context.subscribers.filter(function(fn) {
            return fn !== cb;
          });
          context.fire = context.subscribers.reduce(chainFunction, defaultFunction);
        }
      };
      evs[eventName] = rv[eventName] = context;
      return context;
    }
    function addConfiguredEvents(cfg) {
      keys(cfg).forEach(function(eventName) {
        var args = cfg[eventName];
        if (isArray2(args)) {
          add(eventName, cfg[eventName][0], cfg[eventName][1]);
        } else if (args === "asap") {
          var context = add(eventName, mirror, function fire() {
            var i3 = arguments.length, args2 = new Array(i3);
            while (i3--)
              args2[i3] = arguments[i3];
            context.subscribers.forEach(function(fn) {
              asap$1(function fireEvent() {
                fn.apply(null, args2);
              });
            });
          });
        } else
          throw new exceptions.InvalidArgument("Invalid event config");
      });
    }
  }
  function makeClassConstructor(prototype, constructor) {
    derive(constructor).from({ prototype });
    return constructor;
  }
  function createTableConstructor(db) {
    return makeClassConstructor(Table.prototype, function Table2(name, tableSchema, trans) {
      this.db = db;
      this._tx = trans;
      this.name = name;
      this.schema = tableSchema;
      this.hook = db._allTables[name] ? db._allTables[name].hook : Events(null, {
        creating: [hookCreatingChain, nop],
        reading: [pureFunctionChain, mirror],
        updating: [hookUpdatingChain, nop],
        deleting: [hookDeletingChain, nop]
      });
    });
  }
  function isPlainKeyRange(ctx, ignoreLimitFilter) {
    return !(ctx.filter || ctx.algorithm || ctx.or) && (ignoreLimitFilter ? ctx.justLimit : !ctx.replayFilter);
  }
  function addFilter(ctx, fn) {
    ctx.filter = combine(ctx.filter, fn);
  }
  function addReplayFilter(ctx, factory, isLimitFilter) {
    var curr = ctx.replayFilter;
    ctx.replayFilter = curr ? function() {
      return combine(curr(), factory());
    } : factory;
    ctx.justLimit = isLimitFilter && !curr;
  }
  function addMatchFilter(ctx, fn) {
    ctx.isMatch = combine(ctx.isMatch, fn);
  }
  function getIndexOrStore(ctx, coreSchema) {
    if (ctx.isPrimKey)
      return coreSchema.primaryKey;
    var index = coreSchema.getIndexByKeyPath(ctx.index);
    if (!index)
      throw new exceptions.Schema("KeyPath " + ctx.index + " on object store " + coreSchema.name + " is not indexed");
    return index;
  }
  function openCursor(ctx, coreTable, trans) {
    var index = getIndexOrStore(ctx, coreTable.schema);
    return coreTable.openCursor({
      trans,
      values: !ctx.keysOnly,
      reverse: ctx.dir === "prev",
      unique: !!ctx.unique,
      query: {
        index,
        range: ctx.range
      }
    });
  }
  function iter(ctx, fn, coreTrans, coreTable) {
    var filter = ctx.replayFilter ? combine(ctx.filter, ctx.replayFilter()) : ctx.filter;
    if (!ctx.or) {
      return iterate(openCursor(ctx, coreTable, coreTrans), combine(ctx.algorithm, filter), fn, !ctx.keysOnly && ctx.valueMapper);
    } else {
      var set_1 = {};
      var union2 = function(item, cursor, advance) {
        if (!filter || filter(cursor, advance, function(result) {
          return cursor.stop(result);
        }, function(err) {
          return cursor.fail(err);
        })) {
          var primaryKey = cursor.primaryKey;
          var key = "" + primaryKey;
          if (key === "[object ArrayBuffer]")
            key = "" + new Uint8Array(primaryKey);
          if (!hasOwn(set_1, key)) {
            set_1[key] = true;
            fn(item, cursor, advance);
          }
        }
      };
      return Promise.all([
        ctx.or._iterate(union2, coreTrans),
        iterate(openCursor(ctx, coreTable, coreTrans), ctx.algorithm, union2, !ctx.keysOnly && ctx.valueMapper)
      ]);
    }
  }
  function iterate(cursorPromise, filter, fn, valueMapper) {
    var mappedFn = valueMapper ? function(x, c, a) {
      return fn(valueMapper(x), c, a);
    } : fn;
    var wrappedFn = wrap(mappedFn);
    return cursorPromise.then(function(cursor) {
      if (cursor) {
        return cursor.start(function() {
          var c = function() {
            return cursor.continue();
          };
          if (!filter || filter(cursor, function(advancer) {
            return c = advancer;
          }, function(val) {
            cursor.stop(val);
            c = nop;
          }, function(e) {
            cursor.fail(e);
            c = nop;
          }))
            wrappedFn(cursor.value, cursor, function(advancer) {
              return c = advancer;
            });
          c();
        });
      }
    });
  }
  var Collection = (function() {
    function Collection2() {
    }
    Collection2.prototype._read = function(fn, cb) {
      var ctx = this._ctx;
      return ctx.error ? ctx.table._trans(null, rejection.bind(null, ctx.error)) : ctx.table._trans("readonly", fn).then(cb);
    };
    Collection2.prototype._write = function(fn) {
      var ctx = this._ctx;
      return ctx.error ? ctx.table._trans(null, rejection.bind(null, ctx.error)) : ctx.table._trans("readwrite", fn, "locked");
    };
    Collection2.prototype._addAlgorithm = function(fn) {
      var ctx = this._ctx;
      ctx.algorithm = combine(ctx.algorithm, fn);
    };
    Collection2.prototype._iterate = function(fn, coreTrans) {
      return iter(this._ctx, fn, coreTrans, this._ctx.table.core);
    };
    Collection2.prototype.clone = function(props2) {
      var rv = Object.create(this.constructor.prototype), ctx = Object.create(this._ctx);
      if (props2)
        extend2(ctx, props2);
      rv._ctx = ctx;
      return rv;
    };
    Collection2.prototype.raw = function() {
      this._ctx.valueMapper = null;
      return this;
    };
    Collection2.prototype.each = function(fn) {
      var ctx = this._ctx;
      return this._read(function(trans) {
        return iter(ctx, fn, trans, ctx.table.core);
      });
    };
    Collection2.prototype.count = function(cb) {
      var _this = this;
      return this._read(function(trans) {
        var ctx = _this._ctx;
        var coreTable = ctx.table.core;
        if (isPlainKeyRange(ctx, true)) {
          return coreTable.count({
            trans,
            query: {
              index: getIndexOrStore(ctx, coreTable.schema),
              range: ctx.range
            }
          }).then(function(count2) {
            return Math.min(count2, ctx.limit);
          });
        } else {
          var count = 0;
          return iter(ctx, function() {
            ++count;
            return false;
          }, trans, coreTable).then(function() {
            return count;
          });
        }
      }).then(cb);
    };
    Collection2.prototype.sortBy = function(keyPath, cb) {
      var parts = keyPath.split(".").reverse(), lastPart = parts[0], lastIndex = parts.length - 1;
      function getval(obj, i2) {
        if (i2)
          return getval(obj[parts[i2]], i2 - 1);
        return obj[lastPart];
      }
      var order = this._ctx.dir === "next" ? 1 : -1;
      function sorter(a, b) {
        var aVal = getval(a, lastIndex), bVal = getval(b, lastIndex);
        return cmp(aVal, bVal) * order;
      }
      return this.toArray(function(a) {
        return a.slice().sort(sorter);
      }).then(cb);
    };
    Collection2.prototype.toArray = function(cb) {
      var _this = this;
      return this._read(function(trans) {
        var ctx = _this._ctx;
        if (isPlainKeyRange(ctx, true) && ctx.limit > 0) {
          var valueMapper_1 = ctx.valueMapper;
          var index = getIndexOrStore(ctx, ctx.table.core.schema);
          return ctx.table.core.query({
            trans,
            limit: ctx.limit,
            values: true,
            direction: ctx.dir === "prev" ? "prev" : void 0,
            query: {
              index,
              range: ctx.range
            }
          }).then(function(_a4) {
            var result = _a4.result;
            return valueMapper_1 ? result.map(valueMapper_1) : result;
          });
        } else {
          var a_1 = [];
          return iter(ctx, function(item) {
            return a_1.push(item);
          }, trans, ctx.table.core).then(function() {
            return a_1;
          });
        }
      }, cb);
    };
    Collection2.prototype.offset = function(offset) {
      var ctx = this._ctx;
      if (offset <= 0)
        return this;
      ctx.offset += offset;
      if (isPlainKeyRange(ctx)) {
        addReplayFilter(ctx, function() {
          var offsetLeft = offset;
          return function(cursor, advance) {
            if (offsetLeft === 0)
              return true;
            if (offsetLeft === 1) {
              --offsetLeft;
              return false;
            }
            advance(function() {
              cursor.advance(offsetLeft);
              offsetLeft = 0;
            });
            return false;
          };
        });
      } else {
        addReplayFilter(ctx, function() {
          var offsetLeft = offset;
          return function() {
            return --offsetLeft < 0;
          };
        });
      }
      return this;
    };
    Collection2.prototype.limit = function(numRows) {
      this._ctx.limit = Math.min(this._ctx.limit, numRows);
      addReplayFilter(this._ctx, function() {
        var rowsLeft = numRows;
        return function(cursor, advance, resolve) {
          if (--rowsLeft <= 0)
            advance(resolve);
          return rowsLeft >= 0;
        };
      }, true);
      return this;
    };
    Collection2.prototype.until = function(filterFunction, bIncludeStopEntry) {
      addFilter(this._ctx, function(cursor, advance, resolve) {
        if (filterFunction(cursor.value)) {
          advance(resolve);
          return bIncludeStopEntry;
        } else {
          return true;
        }
      });
      return this;
    };
    Collection2.prototype.first = function(cb) {
      return this.limit(1).toArray(function(a) {
        return a[0];
      }).then(cb);
    };
    Collection2.prototype.last = function(cb) {
      return this.reverse().first(cb);
    };
    Collection2.prototype.filter = function(filterFunction) {
      addFilter(this._ctx, function(cursor) {
        return filterFunction(cursor.value);
      });
      addMatchFilter(this._ctx, filterFunction);
      return this;
    };
    Collection2.prototype.and = function(filter) {
      return this.filter(filter);
    };
    Collection2.prototype.or = function(indexName) {
      return new this.db.WhereClause(this._ctx.table, indexName, this);
    };
    Collection2.prototype.reverse = function() {
      this._ctx.dir = this._ctx.dir === "prev" ? "next" : "prev";
      if (this._ondirectionchange)
        this._ondirectionchange(this._ctx.dir);
      return this;
    };
    Collection2.prototype.desc = function() {
      return this.reverse();
    };
    Collection2.prototype.eachKey = function(cb) {
      var ctx = this._ctx;
      ctx.keysOnly = !ctx.isMatch;
      return this.each(function(val, cursor) {
        cb(cursor.key, cursor);
      });
    };
    Collection2.prototype.eachUniqueKey = function(cb) {
      this._ctx.unique = "unique";
      return this.eachKey(cb);
    };
    Collection2.prototype.eachPrimaryKey = function(cb) {
      var ctx = this._ctx;
      ctx.keysOnly = !ctx.isMatch;
      return this.each(function(val, cursor) {
        cb(cursor.primaryKey, cursor);
      });
    };
    Collection2.prototype.keys = function(cb) {
      var ctx = this._ctx;
      ctx.keysOnly = !ctx.isMatch;
      var a = [];
      return this.each(function(item, cursor) {
        a.push(cursor.key);
      }).then(function() {
        return a;
      }).then(cb);
    };
    Collection2.prototype.primaryKeys = function(cb) {
      var ctx = this._ctx;
      if (isPlainKeyRange(ctx, true) && ctx.limit > 0) {
        return this._read(function(trans) {
          var index = getIndexOrStore(ctx, ctx.table.core.schema);
          return ctx.table.core.query({
            trans,
            values: false,
            limit: ctx.limit,
            direction: ctx.dir === "prev" ? "prev" : void 0,
            query: {
              index,
              range: ctx.range
            }
          });
        }).then(function(_a4) {
          var result = _a4.result;
          return result;
        }).then(cb);
      }
      ctx.keysOnly = !ctx.isMatch;
      var a = [];
      return this.each(function(item, cursor) {
        a.push(cursor.primaryKey);
      }).then(function() {
        return a;
      }).then(cb);
    };
    Collection2.prototype.uniqueKeys = function(cb) {
      this._ctx.unique = "unique";
      return this.keys(cb);
    };
    Collection2.prototype.firstKey = function(cb) {
      return this.limit(1).keys(function(a) {
        return a[0];
      }).then(cb);
    };
    Collection2.prototype.lastKey = function(cb) {
      return this.reverse().firstKey(cb);
    };
    Collection2.prototype.distinct = function() {
      var ctx = this._ctx, idx = ctx.index && ctx.table.schema.idxByName[ctx.index];
      if (!idx || !idx.multi)
        return this;
      var set = {};
      addFilter(this._ctx, function(cursor) {
        var strKey = cursor.primaryKey.toString();
        var found = hasOwn(set, strKey);
        set[strKey] = true;
        return !found;
      });
      return this;
    };
    Collection2.prototype.modify = function(changes) {
      var _this = this;
      var ctx = this._ctx;
      return this._write(function(trans) {
        var modifyer;
        if (typeof changes === "function") {
          modifyer = changes;
        } else {
          modifyer = function(item) {
            return applyUpdateSpec(item, changes);
          };
        }
        var coreTable = ctx.table.core;
        var _a4 = coreTable.schema.primaryKey, outbound = _a4.outbound, extractKey = _a4.extractKey;
        var limit = 200;
        var modifyChunkSize = _this.db._options.modifyChunkSize;
        if (modifyChunkSize) {
          if (typeof modifyChunkSize == "object") {
            limit = modifyChunkSize[coreTable.name] || modifyChunkSize["*"] || 200;
          } else {
            limit = modifyChunkSize;
          }
        }
        var totalFailures = [];
        var successCount = 0;
        var failedKeys = [];
        var applyMutateResult = function(expectedCount, res) {
          var failures = res.failures, numFailures = res.numFailures;
          successCount += expectedCount - numFailures;
          for (var _i = 0, _a5 = keys(failures); _i < _a5.length; _i++) {
            var pos = _a5[_i];
            totalFailures.push(failures[pos]);
          }
        };
        var isUnconditionalDelete = changes === deleteCallback;
        return _this.clone().primaryKeys().then(function(keys2) {
          var criteria = isPlainKeyRange(ctx) && ctx.limit === Infinity && (typeof changes !== "function" || isUnconditionalDelete) && {
            index: ctx.index,
            range: ctx.range
          };
          var nextChunk = function(offset) {
            var count = Math.min(limit, keys2.length - offset);
            var keysInChunk = keys2.slice(offset, offset + count);
            return (isUnconditionalDelete ? Promise.resolve([]) : coreTable.getMany({
              trans,
              keys: keysInChunk,
              cache: "immutable"
            })).then(function(values) {
              var addValues = [];
              var putValues = [];
              var putKeys = outbound ? [] : null;
              var deleteKeys = isUnconditionalDelete ? keysInChunk : [];
              if (!isUnconditionalDelete)
                for (var i2 = 0; i2 < count; ++i2) {
                  var origValue = values[i2];
                  var ctx_1 = {
                    value: deepClone(origValue),
                    primKey: keys2[offset + i2]
                  };
                  if (modifyer.call(ctx_1, ctx_1.value, ctx_1) !== false) {
                    if (ctx_1.value == null) {
                      deleteKeys.push(keys2[offset + i2]);
                    } else if (!outbound && cmp(extractKey(origValue), extractKey(ctx_1.value)) !== 0) {
                      deleteKeys.push(keys2[offset + i2]);
                      addValues.push(ctx_1.value);
                    } else {
                      putValues.push(ctx_1.value);
                      if (outbound)
                        putKeys.push(keys2[offset + i2]);
                    }
                  }
                }
              return Promise.resolve(addValues.length > 0 && coreTable.mutate({ trans, type: "add", values: addValues }).then(function(res) {
                for (var pos in res.failures) {
                  deleteKeys.splice(parseInt(pos), 1);
                }
                applyMutateResult(addValues.length, res);
              })).then(function() {
                return (putValues.length > 0 || criteria && typeof changes === "object") && coreTable.mutate({
                  trans,
                  type: "put",
                  keys: putKeys,
                  values: putValues,
                  criteria,
                  changeSpec: typeof changes !== "function" && changes,
                  isAdditionalChunk: offset > 0
                }).then(function(res) {
                  return applyMutateResult(putValues.length, res);
                });
              }).then(function() {
                return (deleteKeys.length > 0 || criteria && isUnconditionalDelete) && coreTable.mutate({
                  trans,
                  type: "delete",
                  keys: deleteKeys,
                  criteria,
                  isAdditionalChunk: offset > 0
                }).then(function(res) {
                  return builtInDeletionTrigger(ctx.table, deleteKeys, res);
                }).then(function(res) {
                  return applyMutateResult(deleteKeys.length, res);
                });
              }).then(function() {
                return keys2.length > offset + count && nextChunk(offset + limit);
              });
            });
          };
          return nextChunk(0).then(function() {
            if (totalFailures.length > 0)
              throw new ModifyError("Error modifying one or more objects", totalFailures, successCount, failedKeys);
            return keys2.length;
          });
        });
      });
    };
    Collection2.prototype.delete = function() {
      var ctx = this._ctx, range = ctx.range;
      if (isPlainKeyRange(ctx) && !ctx.table.schema.yProps && (ctx.isPrimKey || range.type === 3)) {
        return this._write(function(trans) {
          var primaryKey = ctx.table.core.schema.primaryKey;
          var coreRange = range;
          return ctx.table.core.count({ trans, query: { index: primaryKey, range: coreRange } }).then(function(count) {
            return ctx.table.core.mutate({ trans, type: "deleteRange", range: coreRange }).then(function(_a4) {
              var failures = _a4.failures, numFailures = _a4.numFailures;
              if (numFailures)
                throw new ModifyError("Could not delete some values", Object.keys(failures).map(function(pos) {
                  return failures[pos];
                }), count - numFailures);
              return count - numFailures;
            });
          });
        });
      }
      return this.modify(deleteCallback);
    };
    return Collection2;
  })();
  var deleteCallback = function(value, ctx) {
    return ctx.value = null;
  };
  function createCollectionConstructor(db) {
    return makeClassConstructor(Collection.prototype, function Collection2(whereClause, keyRangeGenerator) {
      this.db = db;
      var keyRange = AnyRange, error2 = null;
      if (keyRangeGenerator)
        try {
          keyRange = keyRangeGenerator();
        } catch (ex) {
          error2 = ex;
        }
      var whereCtx = whereClause._ctx;
      var table = whereCtx.table;
      var readingHook = table.hook.reading.fire;
      this._ctx = {
        table,
        index: whereCtx.index,
        isPrimKey: !whereCtx.index || table.schema.primKey.keyPath && whereCtx.index === table.schema.primKey.name,
        range: keyRange,
        keysOnly: false,
        dir: "next",
        unique: "",
        algorithm: null,
        filter: null,
        replayFilter: null,
        justLimit: true,
        isMatch: null,
        offset: 0,
        limit: Infinity,
        error: error2,
        or: whereCtx.or,
        valueMapper: readingHook !== mirror ? readingHook : null
      };
    });
  }
  function simpleCompare(a, b) {
    return a < b ? -1 : a === b ? 0 : 1;
  }
  function simpleCompareReverse(a, b) {
    return a > b ? -1 : a === b ? 0 : 1;
  }
  function fail(collectionOrWhereClause, err, T) {
    var collection = collectionOrWhereClause instanceof WhereClause ? new collectionOrWhereClause.Collection(collectionOrWhereClause) : collectionOrWhereClause;
    collection._ctx.error = T ? new T(err) : new TypeError(err);
    return collection;
  }
  function emptyCollection(whereClause) {
    var collection = new whereClause.Collection(whereClause, function() {
      return rangeEqual("");
    });
    collection._addAlgorithm(function() {
      return false;
    });
    return collection;
  }
  function upperFactory(dir) {
    return dir === "next" ? function(s) {
      return s.toUpperCase();
    } : function(s) {
      return s.toLowerCase();
    };
  }
  function lowerFactory(dir) {
    return dir === "next" ? function(s) {
      return s.toLowerCase();
    } : function(s) {
      return s.toUpperCase();
    };
  }
  function nextCasing(key, lowerKey, upperNeedle, lowerNeedle, cmp2, dir) {
    var length = Math.min(key.length, lowerNeedle.length);
    var llp = -1;
    for (var i2 = 0; i2 < length; ++i2) {
      var lwrKeyChar = lowerKey[i2];
      if (lwrKeyChar !== lowerNeedle[i2]) {
        if (cmp2(key[i2], upperNeedle[i2]) < 0)
          return key.substr(0, i2) + upperNeedle[i2] + upperNeedle.substr(i2 + 1);
        if (cmp2(key[i2], lowerNeedle[i2]) < 0)
          return key.substr(0, i2) + lowerNeedle[i2] + upperNeedle.substr(i2 + 1);
        if (llp >= 0)
          return key.substr(0, llp) + lowerKey[llp] + upperNeedle.substr(llp + 1);
        return null;
      }
      if (cmp2(key[i2], lwrKeyChar) < 0)
        llp = i2;
    }
    if (length < lowerNeedle.length && dir === "next")
      return key + upperNeedle.substr(key.length);
    if (length < key.length && dir === "prev")
      return key.substr(0, upperNeedle.length);
    return llp < 0 ? null : key.substr(0, llp) + lowerNeedle[llp] + upperNeedle.substr(llp + 1);
  }
  function addIgnoreCaseAlgorithm(whereClause, match, needles, suffix) {
    var upper, lower, compare, upperNeedles, lowerNeedles, direction, nextKeySuffix, needlesLen = needles.length;
    if (!needles.every(function(s) {
      return typeof s === "string";
    })) {
      return fail(whereClause, STRING_EXPECTED);
    }
    function initDirection(dir) {
      upper = upperFactory(dir);
      lower = lowerFactory(dir);
      compare = dir === "next" ? simpleCompare : simpleCompareReverse;
      var needleBounds = needles.map(function(needle) {
        return { lower: lower(needle), upper: upper(needle) };
      }).sort(function(a, b) {
        return compare(a.lower, b.lower);
      });
      upperNeedles = needleBounds.map(function(nb) {
        return nb.upper;
      });
      lowerNeedles = needleBounds.map(function(nb) {
        return nb.lower;
      });
      direction = dir;
      nextKeySuffix = dir === "next" ? "" : suffix;
    }
    initDirection("next");
    var c = new whereClause.Collection(whereClause, function() {
      return createRange(upperNeedles[0], lowerNeedles[needlesLen - 1] + suffix);
    });
    c._ondirectionchange = function(direction2) {
      initDirection(direction2);
    };
    var firstPossibleNeedle = 0;
    c._addAlgorithm(function(cursor, advance, resolve) {
      var key = cursor.key;
      if (typeof key !== "string")
        return false;
      var lowerKey = lower(key);
      if (match(lowerKey, lowerNeedles, firstPossibleNeedle)) {
        return true;
      } else {
        var lowestPossibleCasing = null;
        for (var i2 = firstPossibleNeedle; i2 < needlesLen; ++i2) {
          var casing = nextCasing(key, lowerKey, upperNeedles[i2], lowerNeedles[i2], compare, direction);
          if (casing === null && lowestPossibleCasing === null)
            firstPossibleNeedle = i2 + 1;
          else if (lowestPossibleCasing === null || compare(lowestPossibleCasing, casing) > 0) {
            lowestPossibleCasing = casing;
          }
        }
        if (lowestPossibleCasing !== null) {
          advance(function() {
            cursor.continue(lowestPossibleCasing + nextKeySuffix);
          });
        } else {
          advance(resolve);
        }
        return false;
      }
    });
    return c;
  }
  function createRange(lower, upper, lowerOpen, upperOpen) {
    return {
      type: 2,
      lower,
      upper,
      lowerOpen,
      upperOpen
    };
  }
  function rangeEqual(value) {
    return {
      type: 1,
      lower: value,
      upper: value
    };
  }
  var WhereClause = (function() {
    function WhereClause2() {
    }
    Object.defineProperty(WhereClause2.prototype, "Collection", {
      get: function() {
        return this._ctx.table.db.Collection;
      },
      enumerable: false,
      configurable: true
    });
    WhereClause2.prototype.between = function(lower, upper, includeLower, includeUpper) {
      includeLower = includeLower !== false;
      includeUpper = includeUpper === true;
      try {
        if (this._cmp(lower, upper) > 0 || this._cmp(lower, upper) === 0 && (includeLower || includeUpper) && !(includeLower && includeUpper))
          return emptyCollection(this);
        return new this.Collection(this, function() {
          return createRange(lower, upper, !includeLower, !includeUpper);
        });
      } catch (e) {
        return fail(this, INVALID_KEY_ARGUMENT);
      }
    };
    WhereClause2.prototype.equals = function(value) {
      if (value == null)
        return fail(this, INVALID_KEY_ARGUMENT);
      return new this.Collection(this, function() {
        return rangeEqual(value);
      });
    };
    WhereClause2.prototype.above = function(value) {
      if (value == null)
        return fail(this, INVALID_KEY_ARGUMENT);
      return new this.Collection(this, function() {
        return createRange(value, void 0, true);
      });
    };
    WhereClause2.prototype.aboveOrEqual = function(value) {
      if (value == null)
        return fail(this, INVALID_KEY_ARGUMENT);
      return new this.Collection(this, function() {
        return createRange(value, void 0, false);
      });
    };
    WhereClause2.prototype.below = function(value) {
      if (value == null)
        return fail(this, INVALID_KEY_ARGUMENT);
      return new this.Collection(this, function() {
        return createRange(void 0, value, false, true);
      });
    };
    WhereClause2.prototype.belowOrEqual = function(value) {
      if (value == null)
        return fail(this, INVALID_KEY_ARGUMENT);
      return new this.Collection(this, function() {
        return createRange(void 0, value);
      });
    };
    WhereClause2.prototype.startsWith = function(str) {
      if (typeof str !== "string")
        return fail(this, STRING_EXPECTED);
      return this.between(str, str + maxString, true, true);
    };
    WhereClause2.prototype.startsWithIgnoreCase = function(str) {
      if (str === "")
        return this.startsWith(str);
      return addIgnoreCaseAlgorithm(this, function(x, a) {
        return x.indexOf(a[0]) === 0;
      }, [str], maxString);
    };
    WhereClause2.prototype.equalsIgnoreCase = function(str) {
      return addIgnoreCaseAlgorithm(this, function(x, a) {
        return x === a[0];
      }, [str], "");
    };
    WhereClause2.prototype.anyOfIgnoreCase = function() {
      var set = getArrayOf.apply(NO_CHAR_ARRAY, arguments);
      if (set.length === 0)
        return emptyCollection(this);
      return addIgnoreCaseAlgorithm(this, function(x, a) {
        return a.indexOf(x) !== -1;
      }, set, "");
    };
    WhereClause2.prototype.startsWithAnyOfIgnoreCase = function() {
      var set = getArrayOf.apply(NO_CHAR_ARRAY, arguments);
      if (set.length === 0)
        return emptyCollection(this);
      return addIgnoreCaseAlgorithm(this, function(x, a) {
        return a.some(function(n) {
          return x.indexOf(n) === 0;
        });
      }, set, maxString);
    };
    WhereClause2.prototype.anyOf = function() {
      var _this = this;
      var set = getArrayOf.apply(NO_CHAR_ARRAY, arguments);
      var compare = this._cmp;
      try {
        set.sort(compare);
      } catch (e) {
        return fail(this, INVALID_KEY_ARGUMENT);
      }
      if (set.length === 0)
        return emptyCollection(this);
      var c = new this.Collection(this, function() {
        return createRange(set[0], set[set.length - 1]);
      });
      c._ondirectionchange = function(direction) {
        compare = direction === "next" ? _this._ascending : _this._descending;
        set.sort(compare);
      };
      var i2 = 0;
      c._addAlgorithm(function(cursor, advance, resolve) {
        var key = cursor.key;
        while (compare(key, set[i2]) > 0) {
          ++i2;
          if (i2 === set.length) {
            advance(resolve);
            return false;
          }
        }
        if (compare(key, set[i2]) === 0) {
          return true;
        } else {
          advance(function() {
            cursor.continue(set[i2]);
          });
          return false;
        }
      });
      return c;
    };
    WhereClause2.prototype.notEqual = function(value) {
      return this.inAnyRange([
        [minKey, value],
        [value, this.db._maxKey]
      ], { includeLowers: false, includeUppers: false });
    };
    WhereClause2.prototype.noneOf = function() {
      var set = getArrayOf.apply(NO_CHAR_ARRAY, arguments);
      if (set.length === 0)
        return new this.Collection(this);
      try {
        set.sort(this._ascending);
      } catch (e) {
        return fail(this, INVALID_KEY_ARGUMENT);
      }
      var ranges = set.reduce(function(res, val) {
        return res ? res.concat([[res[res.length - 1][1], val]]) : [[minKey, val]];
      }, null);
      ranges.push([set[set.length - 1], this.db._maxKey]);
      return this.inAnyRange(ranges, {
        includeLowers: false,
        includeUppers: false
      });
    };
    WhereClause2.prototype.inAnyRange = function(ranges, options3) {
      var _this = this;
      var cmp2 = this._cmp, ascending = this._ascending, descending = this._descending, min = this._min, max = this._max;
      if (ranges.length === 0)
        return emptyCollection(this);
      if (!ranges.every(function(range) {
        return range[0] !== void 0 && range[1] !== void 0 && ascending(range[0], range[1]) <= 0;
      })) {
        return fail(this, "First argument to inAnyRange() must be an Array of two-value Arrays [lower,upper] where upper must not be lower than lower", exceptions.InvalidArgument);
      }
      var includeLowers = !options3 || options3.includeLowers !== false;
      var includeUppers = options3 && options3.includeUppers === true;
      function addRange2(ranges2, newRange) {
        var i2 = 0, l = ranges2.length;
        for (; i2 < l; ++i2) {
          var range = ranges2[i2];
          if (cmp2(newRange[0], range[1]) < 0 && cmp2(newRange[1], range[0]) > 0) {
            range[0] = min(range[0], newRange[0]);
            range[1] = max(range[1], newRange[1]);
            break;
          }
        }
        if (i2 === l)
          ranges2.push(newRange);
        return ranges2;
      }
      var sortDirection = ascending;
      function rangeSorter(a, b) {
        return sortDirection(a[0], b[0]);
      }
      var set;
      try {
        set = ranges.reduce(addRange2, []);
        set.sort(rangeSorter);
      } catch (ex) {
        return fail(this, INVALID_KEY_ARGUMENT);
      }
      var rangePos = 0;
      var keyIsBeyondCurrentEntry = includeUppers ? function(key) {
        return ascending(key, set[rangePos][1]) > 0;
      } : function(key) {
        return ascending(key, set[rangePos][1]) >= 0;
      };
      var keyIsBeforeCurrentEntry = includeLowers ? function(key) {
        return descending(key, set[rangePos][0]) > 0;
      } : function(key) {
        return descending(key, set[rangePos][0]) >= 0;
      };
      function keyWithinCurrentRange(key) {
        return !keyIsBeyondCurrentEntry(key) && !keyIsBeforeCurrentEntry(key);
      }
      var checkKey = keyIsBeyondCurrentEntry;
      var c = new this.Collection(this, function() {
        return createRange(set[0][0], set[set.length - 1][1], !includeLowers, !includeUppers);
      });
      c._ondirectionchange = function(direction) {
        if (direction === "next") {
          checkKey = keyIsBeyondCurrentEntry;
          sortDirection = ascending;
        } else {
          checkKey = keyIsBeforeCurrentEntry;
          sortDirection = descending;
        }
        set.sort(rangeSorter);
      };
      c._addAlgorithm(function(cursor, advance, resolve) {
        var key = cursor.key;
        while (checkKey(key)) {
          ++rangePos;
          if (rangePos === set.length) {
            advance(resolve);
            return false;
          }
        }
        if (keyWithinCurrentRange(key)) {
          return true;
        } else if (_this._cmp(key, set[rangePos][1]) === 0 || _this._cmp(key, set[rangePos][0]) === 0) {
          return false;
        } else {
          advance(function() {
            if (sortDirection === ascending)
              cursor.continue(set[rangePos][0]);
            else
              cursor.continue(set[rangePos][1]);
          });
          return false;
        }
      });
      return c;
    };
    WhereClause2.prototype.startsWithAnyOf = function() {
      var set = getArrayOf.apply(NO_CHAR_ARRAY, arguments);
      if (!set.every(function(s) {
        return typeof s === "string";
      })) {
        return fail(this, "startsWithAnyOf() only works with strings");
      }
      if (set.length === 0)
        return emptyCollection(this);
      return this.inAnyRange(set.map(function(str) {
        return [str, str + maxString];
      }));
    };
    return WhereClause2;
  })();
  function createWhereClauseConstructor(db) {
    return makeClassConstructor(WhereClause.prototype, function WhereClause2(table, index, orCollection) {
      this.db = db;
      this._ctx = {
        table,
        index: index === ":id" ? null : index,
        or: orCollection
      };
      this._cmp = this._ascending = cmp;
      this._descending = function(a, b) {
        return cmp(b, a);
      };
      this._max = function(a, b) {
        return cmp(a, b) > 0 ? a : b;
      };
      this._min = function(a, b) {
        return cmp(a, b) < 0 ? a : b;
      };
      this._IDBKeyRange = db._deps.IDBKeyRange;
      if (!this._IDBKeyRange)
        throw new exceptions.MissingAPI();
    });
  }
  function eventRejectHandler(reject) {
    return wrap(function(event2) {
      preventDefault(event2);
      reject(event2.target.error);
      return false;
    });
  }
  function preventDefault(event2) {
    if (event2.stopPropagation)
      event2.stopPropagation();
    if (event2.preventDefault)
      event2.preventDefault();
  }
  var DEXIE_STORAGE_MUTATED_EVENT_NAME = "storagemutated";
  var STORAGE_MUTATED_DOM_EVENT_NAME = "x-storagemutated-1";
  var globalEvents = Events(null, DEXIE_STORAGE_MUTATED_EVENT_NAME);
  var Transaction = (function() {
    function Transaction2() {
    }
    Transaction2.prototype._lock = function() {
      assert2(!PSD.global);
      ++this._reculock;
      if (this._reculock === 1 && !PSD.global)
        PSD.lockOwnerFor = this;
      return this;
    };
    Transaction2.prototype._unlock = function() {
      assert2(!PSD.global);
      if (--this._reculock === 0) {
        if (!PSD.global)
          PSD.lockOwnerFor = null;
        while (this._blockedFuncs.length > 0 && !this._locked()) {
          var fnAndPSD = this._blockedFuncs.shift();
          try {
            usePSD(fnAndPSD[1], fnAndPSD[0]);
          } catch (e) {
          }
        }
      }
      return this;
    };
    Transaction2.prototype._locked = function() {
      return this._reculock && PSD.lockOwnerFor !== this;
    };
    Transaction2.prototype.create = function(idbtrans) {
      var _this = this;
      if (!this.mode)
        return this;
      var idbdb = this.db.idbdb;
      var dbOpenError = this.db._state.dbOpenError;
      assert2(!this.idbtrans);
      if (!idbtrans && !idbdb) {
        switch (dbOpenError && dbOpenError.name) {
          case "DatabaseClosedError":
            throw new exceptions.DatabaseClosed(dbOpenError);
          case "MissingAPIError":
            throw new exceptions.MissingAPI(dbOpenError.message, dbOpenError);
          default:
            throw new exceptions.OpenFailed(dbOpenError);
        }
      }
      if (!this.active)
        throw new exceptions.TransactionInactive();
      assert2(this._completion._state === null);
      idbtrans = this.idbtrans = idbtrans || (this.db.core ? this.db.core.transaction(this.storeNames, this.mode, { durability: this.chromeTransactionDurability }) : idbdb.transaction(this.storeNames, this.mode, {
        durability: this.chromeTransactionDurability
      }));
      idbtrans.onerror = wrap(function(ev) {
        preventDefault(ev);
        _this._reject(idbtrans.error);
      });
      idbtrans.onabort = wrap(function(ev) {
        preventDefault(ev);
        _this.active && _this._reject(new exceptions.Abort(idbtrans.error));
        _this.active = false;
        _this.on("abort").fire(ev);
      });
      idbtrans.oncomplete = wrap(function() {
        _this.active = false;
        _this._resolve();
        if ("mutatedParts" in idbtrans) {
          globalEvents.storagemutated.fire(idbtrans["mutatedParts"]);
        }
      });
      return this;
    };
    Transaction2.prototype._promise = function(mode, fn, bWriteLock) {
      var _this = this;
      if (mode === "readwrite" && this.mode !== "readwrite")
        return rejection(new exceptions.ReadOnly("Transaction is readonly"));
      if (!this.active)
        return rejection(new exceptions.TransactionInactive());
      if (this._locked()) {
        return new DexiePromise(function(resolve, reject) {
          _this._blockedFuncs.push([
            function() {
              _this._promise(mode, fn, bWriteLock).then(resolve, reject);
            },
            PSD
          ]);
        });
      } else if (bWriteLock) {
        return newScope(function() {
          var p2 = new DexiePromise(function(resolve, reject) {
            _this._lock();
            var rv = fn(resolve, reject, _this);
            if (rv && rv.then)
              rv.then(resolve, reject);
          });
          p2.finally(function() {
            return _this._unlock();
          });
          p2._lib = true;
          return p2;
        });
      } else {
        var p = new DexiePromise(function(resolve, reject) {
          var rv = fn(resolve, reject, _this);
          if (rv && rv.then)
            rv.then(resolve, reject);
        });
        p._lib = true;
        return p;
      }
    };
    Transaction2.prototype._root = function() {
      return this.parent ? this.parent._root() : this;
    };
    Transaction2.prototype.waitFor = function(promiseLike) {
      var root = this._root();
      var promise = DexiePromise.resolve(promiseLike);
      if (root._waitingFor) {
        root._waitingFor = root._waitingFor.then(function() {
          return promise;
        });
      } else {
        root._waitingFor = promise;
        root._waitingQueue = [];
        var store = root.idbtrans.objectStore(root.storeNames[0]);
        (function spin() {
          ++root._spinCount;
          while (root._waitingQueue.length)
            root._waitingQueue.shift()();
          if (root._waitingFor)
            store.get(-Infinity).onsuccess = spin;
        })();
      }
      var currentWaitPromise = root._waitingFor;
      return new DexiePromise(function(resolve, reject) {
        promise.then(function(res) {
          return root._waitingQueue.push(wrap(resolve.bind(null, res)));
        }, function(err) {
          return root._waitingQueue.push(wrap(reject.bind(null, err)));
        }).finally(function() {
          if (root._waitingFor === currentWaitPromise) {
            root._waitingFor = null;
          }
        });
      });
    };
    Transaction2.prototype.abort = function() {
      if (this.active) {
        this.active = false;
        if (this.idbtrans)
          this.idbtrans.abort();
        this._reject(new exceptions.Abort());
      }
    };
    Transaction2.prototype.table = function(tableName) {
      var memoizedTables = this._memoizedTables || (this._memoizedTables = {});
      if (hasOwn(memoizedTables, tableName))
        return memoizedTables[tableName];
      var tableSchema = this.schema[tableName];
      if (!tableSchema) {
        throw new exceptions.NotFound("Table " + tableName + " not part of transaction");
      }
      var transactionBoundTable = new this.db.Table(tableName, tableSchema, this);
      transactionBoundTable.core = this.db.core.table(tableName);
      memoizedTables[tableName] = transactionBoundTable;
      return transactionBoundTable;
    };
    return Transaction2;
  })();
  function createTransactionConstructor(db) {
    return makeClassConstructor(Transaction.prototype, function Transaction2(mode, storeNames, dbschema, chromeTransactionDurability, parent) {
      var _this = this;
      if (mode !== "readonly")
        storeNames.forEach(function(storeName) {
          var _a4;
          var yProps = (_a4 = dbschema[storeName]) === null || _a4 === void 0 ? void 0 : _a4.yProps;
          if (yProps)
            storeNames = storeNames.concat(yProps.map(function(p) {
              return p.updatesTable;
            }));
        });
      this.db = db;
      this.mode = mode;
      this.storeNames = storeNames;
      this.schema = dbschema;
      this.chromeTransactionDurability = chromeTransactionDurability;
      this.idbtrans = null;
      this.on = Events(this, "complete", "error", "abort");
      this.parent = parent || null;
      this.active = true;
      this._reculock = 0;
      this._blockedFuncs = [];
      this._resolve = null;
      this._reject = null;
      this._waitingFor = null;
      this._waitingQueue = null;
      this._spinCount = 0;
      this._completion = new DexiePromise(function(resolve, reject) {
        _this._resolve = resolve;
        _this._reject = reject;
      });
      this._completion.then(function() {
        _this.active = false;
        _this.on.complete.fire();
      }, function(e) {
        var wasActive = _this.active;
        _this.active = false;
        _this.on.error.fire(e);
        _this.parent ? _this.parent._reject(e) : wasActive && _this.idbtrans && _this.idbtrans.abort();
        return rejection(e);
      });
    });
  }
  function createIndexSpec(name, keyPath, unique, multi, auto, compound, isPrimKey, type2) {
    return {
      name,
      keyPath,
      unique,
      multi,
      auto,
      compound,
      src: (unique && !isPrimKey ? "&" : "") + (multi ? "*" : "") + (auto ? "++" : "") + nameFromKeyPath(keyPath),
      type: type2
    };
  }
  function nameFromKeyPath(keyPath) {
    return typeof keyPath === "string" ? keyPath : keyPath ? "[" + [].join.call(keyPath, "+") + "]" : "";
  }
  function createTableSchema(name, primKey, indexes) {
    return {
      name,
      primKey,
      indexes,
      mappedClass: null,
      idxByName: arrayToObject(indexes, function(index) {
        return [index.name, index];
      })
    };
  }
  function safariMultiStoreFix(storeNames) {
    return storeNames.length === 1 ? storeNames[0] : storeNames;
  }
  var getMaxKey = function(IdbKeyRange) {
    try {
      IdbKeyRange.only([[]]);
      getMaxKey = function() {
        return [[]];
      };
      return [[]];
    } catch (e) {
      getMaxKey = function() {
        return maxString;
      };
      return maxString;
    }
  };
  function getKeyExtractor(keyPath) {
    if (keyPath == null) {
      return function() {
        return void 0;
      };
    } else if (typeof keyPath === "string") {
      return getSinglePathKeyExtractor(keyPath);
    } else {
      return function(obj) {
        return getByKeyPath(obj, keyPath);
      };
    }
  }
  function getSinglePathKeyExtractor(keyPath) {
    var split = keyPath.split(".");
    if (split.length === 1) {
      return function(obj) {
        return obj[keyPath];
      };
    } else {
      return function(obj) {
        return getByKeyPath(obj, keyPath);
      };
    }
  }
  function arrayify(arrayLike) {
    return [].slice.call(arrayLike);
  }
  var _id_counter = 0;
  function getKeyPathAlias(keyPath) {
    return keyPath == null ? ":id" : typeof keyPath === "string" ? keyPath : "[".concat(keyPath.join("+"), "]");
  }
  function createDBCore(db, IdbKeyRange, tmpTrans) {
    function extractSchema(db2, trans) {
      var tables2 = arrayify(db2.objectStoreNames);
      var tempStore = tables2.length > 0 ? trans.objectStore(tables2[0]) : {};
      return {
        schema: {
          name: db2.name,
          tables: tables2.map(function(table) {
            return trans.objectStore(table);
          }).map(function(store) {
            var keyPath = store.keyPath, autoIncrement = store.autoIncrement;
            var compound = isArray2(keyPath);
            var outbound = keyPath == null;
            var indexByKeyPath = {};
            var result = {
              name: store.name,
              primaryKey: {
                name: null,
                isPrimaryKey: true,
                outbound,
                compound,
                keyPath,
                autoIncrement,
                unique: true,
                extractKey: getKeyExtractor(keyPath)
              },
              indexes: arrayify(store.indexNames).map(function(indexName) {
                return store.index(indexName);
              }).map(function(index) {
                var name = index.name, unique = index.unique, multiEntry = index.multiEntry, keyPath2 = index.keyPath;
                var compound2 = isArray2(keyPath2);
                var result2 = {
                  name,
                  compound: compound2,
                  keyPath: keyPath2,
                  unique,
                  multiEntry,
                  extractKey: getKeyExtractor(keyPath2)
                };
                indexByKeyPath[getKeyPathAlias(keyPath2)] = result2;
                return result2;
              }),
              getIndexByKeyPath: function(keyPath2) {
                return indexByKeyPath[getKeyPathAlias(keyPath2)];
              }
            };
            indexByKeyPath[":id"] = result.primaryKey;
            if (keyPath != null) {
              indexByKeyPath[getKeyPathAlias(keyPath)] = result.primaryKey;
            }
            return result;
          })
        },
        hasGetAll: tables2.length > 0 && "getAll" in tempStore && !(typeof navigator !== "undefined" && /Safari/.test(navigator.userAgent) && !/(Chrome\/|Edge\/)/.test(navigator.userAgent) && [].concat(navigator.userAgent.match(/Safari\/(\d*)/))[1] < 604),
        hasIdb3Features: "getAllRecords" in tempStore
      };
    }
    function makeIDBKeyRange(range) {
      if (range.type === 3)
        return null;
      if (range.type === 4)
        throw new Error("Cannot convert never type to IDBKeyRange");
      var lower = range.lower, upper = range.upper, lowerOpen = range.lowerOpen, upperOpen = range.upperOpen;
      var idbRange = lower === void 0 ? upper === void 0 ? null : IdbKeyRange.upperBound(upper, !!upperOpen) : upper === void 0 ? IdbKeyRange.lowerBound(lower, !!lowerOpen) : IdbKeyRange.bound(lower, upper, !!lowerOpen, !!upperOpen);
      return idbRange;
    }
    function createDbCoreTable(tableSchema) {
      var tableName = tableSchema.name;
      function mutate(_a5) {
        var trans = _a5.trans, type2 = _a5.type, keys2 = _a5.keys, values = _a5.values, range = _a5.range;
        return new Promise(function(resolve, reject) {
          resolve = wrap(resolve);
          var store = trans.objectStore(tableName);
          var outbound = store.keyPath == null;
          var isAddOrPut = type2 === "put" || type2 === "add";
          if (!isAddOrPut && type2 !== "delete" && type2 !== "deleteRange")
            throw new Error("Invalid operation type: " + type2);
          var length = (keys2 || values || { length: 1 }).length;
          if (keys2 && values && keys2.length !== values.length) {
            throw new Error("Given keys array must have same length as given values array.");
          }
          if (length === 0)
            return resolve({
              numFailures: 0,
              failures: {},
              results: [],
              lastResult: void 0
            });
          var req;
          var reqs = [];
          var failures = [];
          var numFailures = 0;
          var errorHandler = function(event2) {
            ++numFailures;
            preventDefault(event2);
          };
          if (type2 === "deleteRange") {
            if (range.type === 4)
              return resolve({
                numFailures,
                failures,
                results: [],
                lastResult: void 0
              });
            if (range.type === 3)
              reqs.push(req = store.clear());
            else
              reqs.push(req = store.delete(makeIDBKeyRange(range)));
          } else {
            var _a6 = isAddOrPut ? outbound ? [values, keys2] : [values, null] : [keys2, null], args1 = _a6[0], args2 = _a6[1];
            if (isAddOrPut) {
              for (var i2 = 0; i2 < length; ++i2) {
                reqs.push(req = args2 && args2[i2] !== void 0 ? store[type2](args1[i2], args2[i2]) : store[type2](args1[i2]));
                req.onerror = errorHandler;
              }
            } else {
              for (var i2 = 0; i2 < length; ++i2) {
                reqs.push(req = store[type2](args1[i2]));
                req.onerror = errorHandler;
              }
            }
          }
          var done = function(event2) {
            var lastResult = event2.target.result;
            reqs.forEach(function(req2, i3) {
              return req2.error != null && (failures[i3] = req2.error);
            });
            resolve({
              numFailures,
              failures,
              results: type2 === "delete" ? keys2 : reqs.map(function(req2) {
                return req2.result;
              }),
              lastResult
            });
          };
          req.onerror = function(event2) {
            errorHandler(event2);
            done(event2);
          };
          req.onsuccess = done;
        });
      }
      function openCursor2(_a5) {
        var trans = _a5.trans, values = _a5.values, query2 = _a5.query, reverse = _a5.reverse, unique = _a5.unique;
        return new Promise(function(resolve, reject) {
          resolve = wrap(resolve);
          var index = query2.index, range = query2.range;
          var store = trans.objectStore(tableName);
          var source = index.isPrimaryKey ? store : store.index(index.name);
          var direction = reverse ? unique ? "prevunique" : "prev" : unique ? "nextunique" : "next";
          var req = values || !("openKeyCursor" in source) ? source.openCursor(makeIDBKeyRange(range), direction) : source.openKeyCursor(makeIDBKeyRange(range), direction);
          req.onerror = eventRejectHandler(reject);
          req.onsuccess = wrap(function(ev) {
            var cursor = req.result;
            if (!cursor) {
              resolve(null);
              return;
            }
            cursor.___id = ++_id_counter;
            cursor.done = false;
            var _cursorContinue = cursor.continue.bind(cursor);
            var _cursorContinuePrimaryKey = cursor.continuePrimaryKey;
            if (_cursorContinuePrimaryKey)
              _cursorContinuePrimaryKey = _cursorContinuePrimaryKey.bind(cursor);
            var _cursorAdvance = cursor.advance.bind(cursor);
            var doThrowCursorIsNotStarted = function() {
              throw new Error("Cursor not started");
            };
            var doThrowCursorIsStopped = function() {
              throw new Error("Cursor not stopped");
            };
            cursor.trans = trans;
            cursor.stop = cursor.continue = cursor.continuePrimaryKey = cursor.advance = doThrowCursorIsNotStarted;
            cursor.fail = wrap(reject);
            cursor.next = function() {
              var _this = this;
              var gotOne = 1;
              return this.start(function() {
                return gotOne-- ? _this.continue() : _this.stop();
              }).then(function() {
                return _this;
              });
            };
            cursor.start = function(callback) {
              var iterationPromise = new Promise(function(resolveIteration, rejectIteration) {
                resolveIteration = wrap(resolveIteration);
                req.onerror = eventRejectHandler(rejectIteration);
                cursor.fail = rejectIteration;
                cursor.stop = function(value) {
                  cursor.stop = cursor.continue = cursor.continuePrimaryKey = cursor.advance = doThrowCursorIsStopped;
                  resolveIteration(value);
                };
              });
              var guardedCallback = function() {
                if (req.result) {
                  try {
                    callback();
                  } catch (err) {
                    cursor.fail(err);
                  }
                } else {
                  cursor.done = true;
                  cursor.start = function() {
                    throw new Error("Cursor behind last entry");
                  };
                  cursor.stop();
                }
              };
              req.onsuccess = wrap(function(ev2) {
                req.onsuccess = guardedCallback;
                guardedCallback();
              });
              cursor.continue = _cursorContinue;
              cursor.continuePrimaryKey = _cursorContinuePrimaryKey;
              cursor.advance = _cursorAdvance;
              guardedCallback();
              return iterationPromise;
            };
            resolve(cursor);
          }, reject);
        });
      }
      function query(hasGetAll2, hasIdb3Features2) {
        return function(request2) {
          return new Promise(function(resolve, reject) {
            var _a5;
            resolve = wrap(resolve);
            var trans = request2.trans, values = request2.values, limit = request2.limit, query2 = request2.query;
            var direction = (_a5 = request2.direction) !== null && _a5 !== void 0 ? _a5 : "next";
            var nonInfinitLimit = limit === Infinity ? void 0 : limit;
            var index = query2.index, range = query2.range;
            var store = trans.objectStore(tableName);
            var source = index.isPrimaryKey ? store : store.index(index.name);
            var idbKeyRange = makeIDBKeyRange(range);
            if (limit === 0)
              return resolve({ result: [] });
            if (hasIdb3Features2) {
              var options3 = {
                query: idbKeyRange,
                count: nonInfinitLimit,
                direction
              };
              var req = values ? source.getAll(options3) : source.getAllKeys(options3);
              req.onsuccess = function(event2) {
                return resolve({ result: event2.target.result });
              };
              req.onerror = eventRejectHandler(reject);
            } else if (hasGetAll2 && direction === "next") {
              var req = values ? source.getAll(idbKeyRange, nonInfinitLimit) : source.getAllKeys(idbKeyRange, nonInfinitLimit);
              req.onsuccess = function(event2) {
                return resolve({ result: event2.target.result });
              };
              req.onerror = eventRejectHandler(reject);
            } else {
              var count_1 = 0;
              var req_1 = values || !("openKeyCursor" in source) ? source.openCursor(idbKeyRange, direction) : source.openKeyCursor(idbKeyRange, direction);
              var result_1 = [];
              req_1.onsuccess = function() {
                var cursor = req_1.result;
                if (!cursor)
                  return resolve({ result: result_1 });
                result_1.push(values ? cursor.value : cursor.primaryKey);
                if (++count_1 === limit)
                  return resolve({ result: result_1 });
                cursor.continue();
              };
              req_1.onerror = eventRejectHandler(reject);
            }
          });
        };
      }
      return {
        name: tableName,
        schema: tableSchema,
        mutate,
        getMany: function(_a5) {
          var trans = _a5.trans, keys2 = _a5.keys;
          return new Promise(function(resolve, reject) {
            resolve = wrap(resolve);
            var store = trans.objectStore(tableName);
            var length = keys2.length;
            var result = new Array(length);
            var keyCount = 0;
            var callbackCount = 0;
            var req;
            var successHandler = function(event2) {
              var req2 = event2.target;
              if ((result[req2._pos] = req2.result) != null)
                ;
              if (++callbackCount === keyCount)
                resolve(result);
            };
            var errorHandler = eventRejectHandler(reject);
            for (var i2 = 0; i2 < length; ++i2) {
              var key = keys2[i2];
              if (key != null) {
                req = store.get(keys2[i2]);
                req._pos = i2;
                req.onsuccess = successHandler;
                req.onerror = errorHandler;
                ++keyCount;
              }
            }
            if (keyCount === 0)
              resolve(result);
          });
        },
        get: function(_a5) {
          var trans = _a5.trans, key = _a5.key;
          return new Promise(function(resolve, reject) {
            resolve = wrap(resolve);
            var store = trans.objectStore(tableName);
            var req = store.get(key);
            req.onsuccess = function(event2) {
              return resolve(event2.target.result);
            };
            req.onerror = eventRejectHandler(reject);
          });
        },
        query: query(hasGetAll, hasIdb3Features),
        openCursor: openCursor2,
        count: function(_a5) {
          var query2 = _a5.query, trans = _a5.trans;
          var index = query2.index, range = query2.range;
          return new Promise(function(resolve, reject) {
            var store = trans.objectStore(tableName);
            var source = index.isPrimaryKey ? store : store.index(index.name);
            var idbKeyRange = makeIDBKeyRange(range);
            var req = idbKeyRange ? source.count(idbKeyRange) : source.count();
            req.onsuccess = wrap(function(ev) {
              return resolve(ev.target.result);
            });
            req.onerror = eventRejectHandler(reject);
          });
        }
      };
    }
    var _a4 = extractSchema(db, tmpTrans), schema = _a4.schema, hasGetAll = _a4.hasGetAll, hasIdb3Features = _a4.hasIdb3Features;
    var tables = schema.tables.map(function(tableSchema) {
      return createDbCoreTable(tableSchema);
    });
    var tableMap = {};
    tables.forEach(function(table) {
      return tableMap[table.name] = table;
    });
    return {
      stack: "dbcore",
      transaction: db.transaction.bind(db),
      table: function(name) {
        var result = tableMap[name];
        if (!result)
          throw new Error("Table '".concat(name, "' not found"));
        return tableMap[name];
      },
      MIN_KEY: -Infinity,
      MAX_KEY: getMaxKey(IdbKeyRange),
      schema
    };
  }
  function createMiddlewareStack(stackImpl, middlewares) {
    return middlewares.reduce(function(down, _a4) {
      var create = _a4.create;
      return __assign(__assign({}, down), create(down));
    }, stackImpl);
  }
  function createMiddlewareStacks(middlewares, idbdb, _a4, tmpTrans) {
    var IDBKeyRange = _a4.IDBKeyRange;
    _a4.indexedDB;
    var dbcore = createMiddlewareStack(createDBCore(idbdb, IDBKeyRange, tmpTrans), middlewares.dbcore);
    return {
      dbcore
    };
  }
  function generateMiddlewareStacks(db, tmpTrans) {
    var idbdb = tmpTrans.db;
    var stacks = createMiddlewareStacks(db._middlewares, idbdb, db._deps, tmpTrans);
    db.core = stacks.dbcore;
    db.tables.forEach(function(table) {
      var tableName = table.name;
      if (db.core.schema.tables.some(function(tbl) {
        return tbl.name === tableName;
      })) {
        table.core = db.core.table(tableName);
        if (db[tableName] instanceof db.Table) {
          db[tableName].core = table.core;
        }
      }
    });
  }
  function setApiOnPlace(db, objs, tableNames, dbschema) {
    tableNames.forEach(function(tableName) {
      var schema = dbschema[tableName];
      objs.forEach(function(obj) {
        var propDesc = getPropertyDescriptor(obj, tableName);
        if (!propDesc || "value" in propDesc && propDesc.value === void 0) {
          if (obj === db.Transaction.prototype || obj instanceof db.Transaction) {
            setProp(obj, tableName, {
              get: function() {
                return this.table(tableName);
              },
              set: function(value) {
                defineProperty(this, tableName, {
                  value,
                  writable: true,
                  configurable: true,
                  enumerable: true
                });
              }
            });
          } else {
            obj[tableName] = new db.Table(tableName, schema);
          }
        }
      });
    });
  }
  function removeTablesApi(db, objs) {
    objs.forEach(function(obj) {
      for (var key in obj) {
        if (obj[key] instanceof db.Table)
          delete obj[key];
      }
    });
  }
  function lowerVersionFirst(a, b) {
    return a._cfg.version - b._cfg.version;
  }
  function runUpgraders(db, oldVersion, idbUpgradeTrans, reject) {
    var globalSchema = db._dbSchema;
    if (idbUpgradeTrans.objectStoreNames.contains("$meta") && !globalSchema.$meta) {
      globalSchema.$meta = createTableSchema("$meta", parseIndexSyntax("")[0], []);
      db._storeNames.push("$meta");
    }
    var trans = db._createTransaction("readwrite", db._storeNames, globalSchema);
    trans.create(idbUpgradeTrans);
    trans._completion.catch(reject);
    var rejectTransaction = trans._reject.bind(trans);
    var transless = PSD.transless || PSD;
    newScope(function() {
      PSD.trans = trans;
      PSD.transless = transless;
      if (oldVersion === 0) {
        keys(globalSchema).forEach(function(tableName) {
          createTable(idbUpgradeTrans, tableName, globalSchema[tableName].primKey, globalSchema[tableName].indexes);
        });
        generateMiddlewareStacks(db, idbUpgradeTrans);
        DexiePromise.follow(function() {
          return db.on.populate.fire(trans);
        }).catch(rejectTransaction);
      } else {
        generateMiddlewareStacks(db, idbUpgradeTrans);
        return getExistingVersion(db, trans, oldVersion).then(function(oldVersion2) {
          return updateTablesAndIndexes(db, oldVersion2, trans, idbUpgradeTrans);
        }).catch(rejectTransaction);
      }
    });
  }
  function patchCurrentVersion(db, idbUpgradeTrans) {
    createMissingTables(db._dbSchema, idbUpgradeTrans);
    if (idbUpgradeTrans.db.version % 10 === 0 && !idbUpgradeTrans.objectStoreNames.contains("$meta")) {
      idbUpgradeTrans.db.createObjectStore("$meta").add(Math.ceil(idbUpgradeTrans.db.version / 10 - 1), "version");
    }
    var globalSchema = buildGlobalSchema(db, db.idbdb, idbUpgradeTrans);
    adjustToExistingIndexNames(db, db._dbSchema, idbUpgradeTrans);
    var diff3 = getSchemaDiff(globalSchema, db._dbSchema);
    var _loop_1 = function(tableChange2) {
      if (tableChange2.change.length || tableChange2.recreate) {
        console.warn("Unable to patch indexes of table ".concat(tableChange2.name, " because it has changes on the type of index or primary key."));
        return { value: void 0 };
      }
      var store = idbUpgradeTrans.objectStore(tableChange2.name);
      tableChange2.add.forEach(function(idx) {
        if (debug)
          console.debug("Dexie upgrade patch: Creating missing index ".concat(tableChange2.name, ".").concat(idx.src));
        addIndex(store, idx);
      });
    };
    for (var _i = 0, _a4 = diff3.change; _i < _a4.length; _i++) {
      var tableChange = _a4[_i];
      var state_1 = _loop_1(tableChange);
      if (typeof state_1 === "object")
        return state_1.value;
    }
  }
  function getExistingVersion(db, trans, oldVersion) {
    if (trans.storeNames.includes("$meta")) {
      return trans.table("$meta").get("version").then(function(metaVersion) {
        return metaVersion != null ? metaVersion : oldVersion;
      });
    } else {
      return DexiePromise.resolve(oldVersion);
    }
  }
  function updateTablesAndIndexes(db, oldVersion, trans, idbUpgradeTrans) {
    var queue = [];
    var versions = db._versions;
    var globalSchema = db._dbSchema = buildGlobalSchema(db, db.idbdb, idbUpgradeTrans);
    var versToRun = versions.filter(function(v) {
      return v._cfg.version >= oldVersion;
    });
    if (versToRun.length === 0) {
      return DexiePromise.resolve();
    }
    versToRun.forEach(function(version2) {
      queue.push(function() {
        var oldSchema = globalSchema;
        var newSchema = version2._cfg.dbschema;
        adjustToExistingIndexNames(db, oldSchema, idbUpgradeTrans);
        adjustToExistingIndexNames(db, newSchema, idbUpgradeTrans);
        globalSchema = db._dbSchema = newSchema;
        var diff3 = getSchemaDiff(oldSchema, newSchema);
        diff3.add.forEach(function(tuple) {
          createTable(idbUpgradeTrans, tuple[0], tuple[1].primKey, tuple[1].indexes);
        });
        diff3.change.forEach(function(change) {
          if (change.recreate) {
            throw new exceptions.Upgrade("Not yet support for changing primary key");
          } else {
            var store_1 = idbUpgradeTrans.objectStore(change.name);
            change.add.forEach(function(idx) {
              return addIndex(store_1, idx);
            });
            change.change.forEach(function(idx) {
              store_1.deleteIndex(idx.name);
              addIndex(store_1, idx);
            });
            change.del.forEach(function(idxName) {
              return store_1.deleteIndex(idxName);
            });
          }
        });
        var contentUpgrade = version2._cfg.contentUpgrade;
        if (contentUpgrade && version2._cfg.version > oldVersion) {
          generateMiddlewareStacks(db, idbUpgradeTrans);
          trans._memoizedTables = {};
          var upgradeSchema_1 = shallowClone2(newSchema);
          diff3.del.forEach(function(table) {
            upgradeSchema_1[table] = oldSchema[table];
          });
          removeTablesApi(db, [db.Transaction.prototype]);
          setApiOnPlace(db, [db.Transaction.prototype], keys(upgradeSchema_1), upgradeSchema_1);
          trans.schema = upgradeSchema_1;
          var contentUpgradeIsAsync_1 = isAsyncFunction(contentUpgrade);
          if (contentUpgradeIsAsync_1) {
            incrementExpectedAwaits();
          }
          var returnValue_1;
          var promiseFollowed = DexiePromise.follow(function() {
            returnValue_1 = contentUpgrade(trans);
            if (returnValue_1) {
              if (contentUpgradeIsAsync_1) {
                var decrementor = decrementExpectedAwaits.bind(null, null);
                returnValue_1.then(decrementor, decrementor);
              }
            }
          });
          return returnValue_1 && typeof returnValue_1.then === "function" ? DexiePromise.resolve(returnValue_1) : promiseFollowed.then(function() {
            return returnValue_1;
          });
        }
      });
      queue.push(function(idbtrans) {
        var newSchema = version2._cfg.dbschema;
        deleteRemovedTables(newSchema, idbtrans);
        removeTablesApi(db, [db.Transaction.prototype]);
        setApiOnPlace(db, [db.Transaction.prototype], db._storeNames, db._dbSchema);
        trans.schema = db._dbSchema;
      });
      queue.push(function(idbtrans) {
        if (db.idbdb.objectStoreNames.contains("$meta")) {
          if (Math.ceil(db.idbdb.version / 10) === version2._cfg.version) {
            db.idbdb.deleteObjectStore("$meta");
            delete db._dbSchema.$meta;
            db._storeNames = db._storeNames.filter(function(name) {
              return name !== "$meta";
            });
          } else {
            idbtrans.objectStore("$meta").put(version2._cfg.version, "version");
          }
        }
      });
    });
    function runQueue() {
      return queue.length ? DexiePromise.resolve(queue.shift()(trans.idbtrans)).then(runQueue) : DexiePromise.resolve();
    }
    return runQueue().then(function() {
      createMissingTables(globalSchema, idbUpgradeTrans);
    });
  }
  function getSchemaDiff(oldSchema, newSchema) {
    var diff3 = {
      del: [],
      add: [],
      change: []
    };
    var table;
    for (table in oldSchema) {
      if (!newSchema[table])
        diff3.del.push(table);
    }
    for (table in newSchema) {
      var oldDef = oldSchema[table], newDef = newSchema[table];
      if (!oldDef) {
        diff3.add.push([table, newDef]);
      } else {
        var change = {
          name: table,
          def: newDef,
          recreate: false,
          del: [],
          add: [],
          change: []
        };
        if ("" + (oldDef.primKey.keyPath || "") !== "" + (newDef.primKey.keyPath || "") || oldDef.primKey.auto !== newDef.primKey.auto) {
          change.recreate = true;
          diff3.change.push(change);
        } else {
          var oldIndexes = oldDef.idxByName;
          var newIndexes = newDef.idxByName;
          var idxName = void 0;
          for (idxName in oldIndexes) {
            if (!newIndexes[idxName])
              change.del.push(idxName);
          }
          for (idxName in newIndexes) {
            var oldIdx = oldIndexes[idxName], newIdx = newIndexes[idxName];
            if (!oldIdx)
              change.add.push(newIdx);
            else if (oldIdx.src !== newIdx.src)
              change.change.push(newIdx);
          }
          if (change.del.length > 0 || change.add.length > 0 || change.change.length > 0) {
            diff3.change.push(change);
          }
        }
      }
    }
    return diff3;
  }
  function createTable(idbtrans, tableName, primKey, indexes) {
    var store = idbtrans.db.createObjectStore(tableName, primKey.keyPath ? { keyPath: primKey.keyPath, autoIncrement: primKey.auto } : { autoIncrement: primKey.auto });
    indexes.forEach(function(idx) {
      return addIndex(store, idx);
    });
    return store;
  }
  function createMissingTables(newSchema, idbtrans) {
    keys(newSchema).forEach(function(tableName) {
      if (!idbtrans.db.objectStoreNames.contains(tableName)) {
        if (debug)
          console.debug("Dexie: Creating missing table", tableName);
        createTable(idbtrans, tableName, newSchema[tableName].primKey, newSchema[tableName].indexes);
      }
    });
  }
  function deleteRemovedTables(newSchema, idbtrans) {
    [].slice.call(idbtrans.db.objectStoreNames).forEach(function(storeName) {
      return newSchema[storeName] == null && idbtrans.db.deleteObjectStore(storeName);
    });
  }
  function addIndex(store, idx) {
    store.createIndex(idx.name, idx.keyPath, {
      unique: idx.unique,
      multiEntry: idx.multi
    });
  }
  function buildGlobalSchema(db, idbdb, tmpTrans) {
    var globalSchema = {};
    var dbStoreNames = slice2(idbdb.objectStoreNames, 0);
    dbStoreNames.forEach(function(storeName) {
      var store = tmpTrans.objectStore(storeName);
      var keyPath = store.keyPath;
      var primKey = createIndexSpec(nameFromKeyPath(keyPath), keyPath || "", true, false, !!store.autoIncrement, keyPath && typeof keyPath !== "string", true);
      var indexes = [];
      for (var j = 0; j < store.indexNames.length; ++j) {
        var idbindex = store.index(store.indexNames[j]);
        keyPath = idbindex.keyPath;
        var index = createIndexSpec(idbindex.name, keyPath, !!idbindex.unique, !!idbindex.multiEntry, false, keyPath && typeof keyPath !== "string", false);
        indexes.push(index);
      }
      globalSchema[storeName] = createTableSchema(storeName, primKey, indexes);
    });
    return globalSchema;
  }
  function readGlobalSchema(db, idbdb, tmpTrans) {
    db.verno = idbdb.version / 10;
    var globalSchema = db._dbSchema = buildGlobalSchema(db, idbdb, tmpTrans);
    db._storeNames = slice2(idbdb.objectStoreNames, 0);
    setApiOnPlace(db, [db._allTables], keys(globalSchema), globalSchema);
  }
  function verifyInstalledSchema(db, tmpTrans) {
    var installedSchema = buildGlobalSchema(db, db.idbdb, tmpTrans);
    var diff3 = getSchemaDiff(installedSchema, db._dbSchema);
    return !(diff3.add.length || diff3.change.some(function(ch) {
      return ch.add.length || ch.change.length;
    }));
  }
  function adjustToExistingIndexNames(db, schema, idbtrans) {
    var storeNames = idbtrans.db.objectStoreNames;
    for (var i2 = 0; i2 < storeNames.length; ++i2) {
      var storeName = storeNames[i2];
      var store = idbtrans.objectStore(storeName);
      db._hasGetAll = "getAll" in store;
      for (var j = 0; j < store.indexNames.length; ++j) {
        var indexName = store.indexNames[j];
        var keyPath = store.index(indexName).keyPath;
        var dexieName = typeof keyPath === "string" ? keyPath : "[" + slice2(keyPath).join("+") + "]";
        if (schema[storeName]) {
          var indexSpec = schema[storeName].idxByName[dexieName];
          if (indexSpec) {
            indexSpec.name = indexName;
            delete schema[storeName].idxByName[dexieName];
            schema[storeName].idxByName[indexName] = indexSpec;
          }
        }
      }
    }
    if (typeof navigator !== "undefined" && /Safari/.test(navigator.userAgent) && !/(Chrome\/|Edge\/)/.test(navigator.userAgent) && _global.WorkerGlobalScope && _global instanceof _global.WorkerGlobalScope && [].concat(navigator.userAgent.match(/Safari\/(\d*)/))[1] < 604) {
      db._hasGetAll = false;
    }
  }
  function parseIndexSyntax(primKeyAndIndexes) {
    return primKeyAndIndexes.split(",").map(function(index, indexNum) {
      var _a4;
      var typeSplit = index.split(":");
      var type2 = (_a4 = typeSplit[1]) === null || _a4 === void 0 ? void 0 : _a4.trim();
      index = typeSplit[0].trim();
      var name = index.replace(/([&*]|\+\+)/g, "");
      var keyPath = /^\[/.test(name) ? name.match(/^\[(.*)\]$/)[1].split("+") : name;
      return createIndexSpec(name, keyPath || null, /\&/.test(index), /\*/.test(index), /\+\+/.test(index), isArray2(keyPath), indexNum === 0, type2);
    });
  }
  var Version = (function() {
    function Version2() {
    }
    Version2.prototype._createTableSchema = function(name, primKey, indexes) {
      return createTableSchema(name, primKey, indexes);
    };
    Version2.prototype._parseIndexSyntax = function(primKeyAndIndexes) {
      return parseIndexSyntax(primKeyAndIndexes);
    };
    Version2.prototype._parseStoresSpec = function(stores, outSchema) {
      var _this = this;
      keys(stores).forEach(function(tableName) {
        if (stores[tableName] !== null) {
          var indexes = _this._parseIndexSyntax(stores[tableName]);
          var primKey = indexes.shift();
          if (!primKey) {
            throw new exceptions.Schema("Invalid schema for table " + tableName + ": " + stores[tableName]);
          }
          primKey.unique = true;
          if (primKey.multi)
            throw new exceptions.Schema("Primary key cannot be multiEntry*");
          indexes.forEach(function(idx) {
            if (idx.auto)
              throw new exceptions.Schema("Only primary key can be marked as autoIncrement (++)");
            if (!idx.keyPath)
              throw new exceptions.Schema("Index must have a name and cannot be an empty string");
          });
          var tblSchema = _this._createTableSchema(tableName, primKey, indexes);
          outSchema[tableName] = tblSchema;
        }
      });
    };
    Version2.prototype.stores = function(stores) {
      var db = this.db;
      this._cfg.storesSource = this._cfg.storesSource ? extend2(this._cfg.storesSource, stores) : stores;
      var versions = db._versions;
      var storesSpec = {};
      var dbschema = {};
      versions.forEach(function(version2) {
        extend2(storesSpec, version2._cfg.storesSource);
        dbschema = version2._cfg.dbschema = {};
        version2._parseStoresSpec(storesSpec, dbschema);
      });
      db._dbSchema = dbschema;
      removeTablesApi(db, [db._allTables, db, db.Transaction.prototype]);
      setApiOnPlace(db, [db._allTables, db, db.Transaction.prototype, this._cfg.tables], keys(dbschema), dbschema);
      db._storeNames = keys(dbschema);
      return this;
    };
    Version2.prototype.upgrade = function(upgradeFunction) {
      this._cfg.contentUpgrade = promisableChain(this._cfg.contentUpgrade || nop, upgradeFunction);
      return this;
    };
    return Version2;
  })();
  function createVersionConstructor(db) {
    return makeClassConstructor(Version.prototype, function Version2(versionNumber) {
      this.db = db;
      this._cfg = {
        version: versionNumber,
        storesSource: null,
        dbschema: {},
        tables: {},
        contentUpgrade: null
      };
    });
  }
  var connections = createConnectionsManager();
  function createConnectionsManager() {
    if (typeof FinalizationRegistry !== "undefined" && typeof WeakRef !== "undefined") {
      var _refs_1 = /* @__PURE__ */ new Set();
      var _registry_1 = new FinalizationRegistry(function(ref) {
        _refs_1.delete(ref);
      });
      var toArray = function() {
        return Array.from(_refs_1).map(function(ref) {
          return ref.deref();
        }).filter(function(db) {
          return db !== void 0;
        });
      };
      var add = function(db) {
        var ref = new WeakRef(db._novip);
        _refs_1.add(ref);
        _registry_1.register(db._novip, ref, ref);
        if (_refs_1.size > db._options.maxConnections) {
          var oldestRef = _refs_1.values().next().value;
          _refs_1.delete(oldestRef);
          _registry_1.unregister(oldestRef);
        }
      };
      var remove = function(db) {
        if (!db)
          return;
        var iterator = _refs_1.values();
        var result = iterator.next();
        while (!result.done) {
          var ref = result.value;
          if (ref.deref() === db._novip) {
            _refs_1.delete(ref);
            _registry_1.unregister(ref);
            return;
          }
          result = iterator.next();
        }
      };
      return { toArray, add, remove };
    } else {
      var connections_1 = [];
      var toArray = function() {
        return connections_1;
      };
      var add = function(db) {
        connections_1.push(db._novip);
      };
      var remove = function(db) {
        if (!db)
          return;
        var index = connections_1.indexOf(db._novip);
        if (index !== -1) {
          connections_1.splice(index, 1);
        }
      };
      return { toArray, add, remove };
    }
  }
  function getDbNamesTable(indexedDB2, IDBKeyRange) {
    var dbNamesDB = indexedDB2["_dbNamesDB"];
    if (!dbNamesDB) {
      dbNamesDB = indexedDB2["_dbNamesDB"] = new Dexie$1(DBNAMES_DB, {
        addons: [],
        indexedDB: indexedDB2,
        IDBKeyRange
      });
      dbNamesDB.version(1).stores({ dbnames: "name" });
    }
    return dbNamesDB.table("dbnames");
  }
  function hasDatabasesNative(indexedDB2) {
    return indexedDB2 && typeof indexedDB2.databases === "function";
  }
  function getDatabaseNames(_a4) {
    var indexedDB2 = _a4.indexedDB, IDBKeyRange = _a4.IDBKeyRange;
    return hasDatabasesNative(indexedDB2) ? Promise.resolve(indexedDB2.databases()).then(function(infos) {
      return infos.map(function(info) {
        return info.name;
      }).filter(function(name) {
        return name !== DBNAMES_DB;
      });
    }) : getDbNamesTable(indexedDB2, IDBKeyRange).toCollection().primaryKeys();
  }
  function _onDatabaseCreated(_a4, name) {
    var indexedDB2 = _a4.indexedDB, IDBKeyRange = _a4.IDBKeyRange;
    !hasDatabasesNative(indexedDB2) && name !== DBNAMES_DB && getDbNamesTable(indexedDB2, IDBKeyRange).put({ name }).catch(nop);
  }
  function _onDatabaseDeleted(_a4, name) {
    var indexedDB2 = _a4.indexedDB, IDBKeyRange = _a4.IDBKeyRange;
    !hasDatabasesNative(indexedDB2) && name !== DBNAMES_DB && getDbNamesTable(indexedDB2, IDBKeyRange).delete(name).catch(nop);
  }
  function vip(fn) {
    return newScope(function() {
      PSD.letThrough = true;
      return fn();
    });
  }
  function idbReady() {
    var isSafari = !navigator.userAgentData && /Safari\//.test(navigator.userAgent) && !/Chrom(e|ium)\//.test(navigator.userAgent);
    if (!isSafari || !indexedDB.databases)
      return Promise.resolve();
    var intervalId;
    return new Promise(function(resolve) {
      var tryIdb = function() {
        return indexedDB.databases().finally(resolve);
      };
      intervalId = setInterval(tryIdb, 100);
      tryIdb();
    }).finally(function() {
      return clearInterval(intervalId);
    });
  }
  var _a3;
  function isEmptyRange(node2) {
    return !("from" in node2);
  }
  var RangeSet = function(fromOrTree, to) {
    if (this) {
      extend2(this, arguments.length ? { d: 1, from: fromOrTree, to: arguments.length > 1 ? to : fromOrTree } : { d: 0 });
    } else {
      var rv = new RangeSet();
      if (fromOrTree && "d" in fromOrTree) {
        extend2(rv, fromOrTree);
      }
      return rv;
    }
  };
  props(RangeSet.prototype, (_a3 = {
    add: function(rangeSet) {
      mergeRanges(this, rangeSet);
      return this;
    },
    addKey: function(key) {
      addRange(this, key, key);
      return this;
    },
    addKeys: function(keys2) {
      var _this = this;
      keys2.forEach(function(key) {
        return addRange(_this, key, key);
      });
      return this;
    },
    hasKey: function(key) {
      var node2 = getRangeSetIterator(this).next(key).value;
      return node2 && cmp(node2.from, key) <= 0 && cmp(node2.to, key) >= 0;
    }
  }, _a3[iteratorSymbol] = function() {
    return getRangeSetIterator(this);
  }, _a3));
  function addRange(target, from, to) {
    var diff3 = cmp(from, to);
    if (isNaN(diff3))
      return;
    if (diff3 > 0)
      throw RangeError();
    if (isEmptyRange(target))
      return extend2(target, { from, to, d: 1 });
    var left = target.l;
    var right = target.r;
    if (cmp(to, target.from) < 0) {
      left ? addRange(left, from, to) : target.l = { from, to, d: 1, l: null, r: null };
      return rebalance(target);
    }
    if (cmp(from, target.to) > 0) {
      right ? addRange(right, from, to) : target.r = { from, to, d: 1, l: null, r: null };
      return rebalance(target);
    }
    if (cmp(from, target.from) < 0) {
      target.from = from;
      target.l = null;
      target.d = right ? right.d + 1 : 1;
    }
    if (cmp(to, target.to) > 0) {
      target.to = to;
      target.r = null;
      target.d = target.l ? target.l.d + 1 : 1;
    }
    var rightWasCutOff = !target.r;
    if (left && !target.l) {
      mergeRanges(target, left);
    }
    if (right && rightWasCutOff) {
      mergeRanges(target, right);
    }
  }
  function mergeRanges(target, newSet) {
    function _addRangeSet(target2, _a4) {
      var from = _a4.from, to = _a4.to, l = _a4.l, r = _a4.r;
      addRange(target2, from, to);
      if (l)
        _addRangeSet(target2, l);
      if (r)
        _addRangeSet(target2, r);
    }
    if (!isEmptyRange(newSet))
      _addRangeSet(target, newSet);
  }
  function rangesOverlap(rangeSet1, rangeSet2) {
    var i1 = getRangeSetIterator(rangeSet2);
    var nextResult1 = i1.next();
    if (nextResult1.done)
      return false;
    var a = nextResult1.value;
    var i2 = getRangeSetIterator(rangeSet1);
    var nextResult2 = i2.next(a.from);
    var b = nextResult2.value;
    while (!nextResult1.done && !nextResult2.done) {
      if (cmp(b.from, a.to) <= 0 && cmp(b.to, a.from) >= 0)
        return true;
      cmp(a.from, b.from) < 0 ? a = (nextResult1 = i1.next(b.from)).value : b = (nextResult2 = i2.next(a.from)).value;
    }
    return false;
  }
  function getRangeSetIterator(node2) {
    var state = isEmptyRange(node2) ? null : { s: 0, n: node2 };
    return {
      next: function(key) {
        var keyProvided = arguments.length > 0;
        while (state) {
          switch (state.s) {
            case 0:
              state.s = 1;
              if (keyProvided) {
                while (state.n.l && cmp(key, state.n.from) < 0)
                  state = { up: state, n: state.n.l, s: 1 };
              } else {
                while (state.n.l)
                  state = { up: state, n: state.n.l, s: 1 };
              }
            case 1:
              state.s = 2;
              if (!keyProvided || cmp(key, state.n.to) <= 0)
                return { value: state.n, done: false };
            case 2:
              if (state.n.r) {
                state.s = 3;
                state = { up: state, n: state.n.r, s: 0 };
                continue;
              }
            case 3:
              state = state.up;
          }
        }
        return { done: true };
      }
    };
  }
  function rebalance(target) {
    var _a4, _b;
    var diff3 = (((_a4 = target.r) === null || _a4 === void 0 ? void 0 : _a4.d) || 0) - (((_b = target.l) === null || _b === void 0 ? void 0 : _b.d) || 0);
    var r = diff3 > 1 ? "r" : diff3 < -1 ? "l" : "";
    if (r) {
      var l = r === "r" ? "l" : "r";
      var rootClone = __assign({}, target);
      var oldRootRight = target[r];
      target.from = oldRootRight.from;
      target.to = oldRootRight.to;
      target[r] = oldRootRight[r];
      rootClone[r] = oldRootRight[l];
      target[l] = rootClone;
      rootClone.d = computeDepth(rootClone);
    }
    target.d = computeDepth(target);
  }
  function computeDepth(_a4) {
    var r = _a4.r, l = _a4.l;
    return (r ? l ? Math.max(r.d, l.d) : r.d : l ? l.d : 0) + 1;
  }
  function extendObservabilitySet(target, newSet) {
    keys(newSet).forEach(function(part) {
      if (target[part])
        mergeRanges(target[part], newSet[part]);
      else
        target[part] = cloneSimpleObjectTree(newSet[part]);
    });
    return target;
  }
  function obsSetsOverlap(os1, os2) {
    return os1.all || os2.all || Object.keys(os1).some(function(key) {
      return os2[key] && rangesOverlap(os2[key], os1[key]);
    });
  }
  var cache = {};
  var unsignaledParts = {};
  var isTaskEnqueued = false;
  function signalSubscribersLazily(part, optimistic) {
    extendObservabilitySet(unsignaledParts, part);
    if (!isTaskEnqueued) {
      isTaskEnqueued = true;
      setTimeout(function() {
        isTaskEnqueued = false;
        var parts = unsignaledParts;
        unsignaledParts = {};
        signalSubscribersNow(parts, false);
      }, 0);
    }
  }
  function signalSubscribersNow(updatedParts, deleteAffectedCacheEntries) {
    if (deleteAffectedCacheEntries === void 0) {
      deleteAffectedCacheEntries = false;
    }
    var queriesToSignal = /* @__PURE__ */ new Set();
    if (updatedParts.all) {
      for (var _i = 0, _a4 = Object.values(cache); _i < _a4.length; _i++) {
        var tblCache = _a4[_i];
        collectTableSubscribers(tblCache, updatedParts, queriesToSignal, deleteAffectedCacheEntries);
      }
    } else {
      for (var key in updatedParts) {
        var parts = /^idb\:\/\/(.*)\/(.*)\//.exec(key);
        if (parts) {
          var dbName = parts[1], tableName = parts[2];
          var tblCache = cache["idb://".concat(dbName, "/").concat(tableName)];
          if (tblCache)
            collectTableSubscribers(tblCache, updatedParts, queriesToSignal, deleteAffectedCacheEntries);
        }
      }
    }
    queriesToSignal.forEach(function(requery) {
      return requery();
    });
  }
  function collectTableSubscribers(tblCache, updatedParts, outQueriesToSignal, deleteAffectedCacheEntries) {
    var updatedEntryLists = [];
    for (var _i = 0, _a4 = Object.entries(tblCache.queries.query); _i < _a4.length; _i++) {
      var _b = _a4[_i], indexName = _b[0], entries = _b[1];
      var filteredEntries = [];
      for (var _c = 0, entries_1 = entries; _c < entries_1.length; _c++) {
        var entry = entries_1[_c];
        if (obsSetsOverlap(updatedParts, entry.obsSet)) {
          entry.subscribers.forEach(function(requery) {
            return outQueriesToSignal.add(requery);
          });
        } else if (deleteAffectedCacheEntries) {
          filteredEntries.push(entry);
        }
      }
      if (deleteAffectedCacheEntries)
        updatedEntryLists.push([indexName, filteredEntries]);
    }
    if (deleteAffectedCacheEntries) {
      for (var _d = 0, updatedEntryLists_1 = updatedEntryLists; _d < updatedEntryLists_1.length; _d++) {
        var _e = updatedEntryLists_1[_d], indexName = _e[0], filteredEntries = _e[1];
        tblCache.queries.query[indexName] = filteredEntries;
      }
    }
  }
  function dexieOpen(db) {
    var state = db._state;
    var indexedDB2 = db._deps.indexedDB;
    if (state.isBeingOpened || db.idbdb)
      return state.dbReadyPromise.then(function() {
        return state.dbOpenError ? rejection(state.dbOpenError) : db;
      });
    state.isBeingOpened = true;
    state.dbOpenError = null;
    state.openComplete = false;
    var openCanceller = state.openCanceller;
    var nativeVerToOpen = Math.round(db.verno * 10);
    var schemaPatchMode = false;
    function throwIfCancelled() {
      if (state.openCanceller !== openCanceller)
        throw new exceptions.DatabaseClosed("db.open() was cancelled");
    }
    var resolveDbReady = state.dbReadyResolve, upgradeTransaction = null, wasCreated = false;
    var tryOpenDB = function() {
      return new DexiePromise(function(resolve, reject) {
        throwIfCancelled();
        if (!indexedDB2)
          throw new exceptions.MissingAPI();
        var dbName = db.name;
        var req = state.autoSchema || !nativeVerToOpen ? indexedDB2.open(dbName) : indexedDB2.open(dbName, nativeVerToOpen);
        if (!req)
          throw new exceptions.MissingAPI();
        req.onerror = eventRejectHandler(reject);
        req.onblocked = wrap(db._fireOnBlocked);
        req.onupgradeneeded = wrap(function(e) {
          upgradeTransaction = req.transaction;
          if (state.autoSchema && !db._options.allowEmptyDB) {
            req.onerror = preventDefault;
            upgradeTransaction.abort();
            req.result.close();
            var delreq = indexedDB2.deleteDatabase(dbName);
            delreq.onsuccess = delreq.onerror = wrap(function() {
              reject(new exceptions.NoSuchDatabase("Database ".concat(dbName, " doesnt exist")));
            });
          } else {
            upgradeTransaction.onerror = eventRejectHandler(reject);
            var oldVer = e.oldVersion > Math.pow(2, 62) ? 0 : e.oldVersion;
            wasCreated = oldVer < 1;
            db.idbdb = req.result;
            if (schemaPatchMode) {
              patchCurrentVersion(db, upgradeTransaction);
            }
            runUpgraders(db, oldVer / 10, upgradeTransaction, reject);
          }
        }, reject);
        req.onsuccess = wrap(function() {
          upgradeTransaction = null;
          var idbdb = db.idbdb = req.result;
          var objectStoreNames = slice2(idbdb.objectStoreNames);
          if (objectStoreNames.length > 0)
            try {
              var tmpTrans = idbdb.transaction(safariMultiStoreFix(objectStoreNames), "readonly");
              if (state.autoSchema)
                readGlobalSchema(db, idbdb, tmpTrans);
              else {
                adjustToExistingIndexNames(db, db._dbSchema, tmpTrans);
                if (!verifyInstalledSchema(db, tmpTrans) && !schemaPatchMode) {
                  console.warn("Dexie SchemaDiff: Schema was extended without increasing the number passed to db.version(). Dexie will add missing parts and increment native version number to workaround this.");
                  idbdb.close();
                  nativeVerToOpen = idbdb.version + 1;
                  schemaPatchMode = true;
                  return resolve(tryOpenDB());
                }
              }
              generateMiddlewareStacks(db, tmpTrans);
            } catch (e) {
            }
          connections.add(db);
          idbdb.onversionchange = wrap(function(ev) {
            state.vcFired = true;
            db.on("versionchange").fire(ev);
          });
          idbdb.onclose = wrap(function() {
            db.close({ disableAutoOpen: false });
          });
          if (wasCreated)
            _onDatabaseCreated(db._deps, dbName);
          resolve();
        }, reject);
      }).catch(function(err) {
        switch (err === null || err === void 0 ? void 0 : err.name) {
          case "UnknownError":
            if (state.PR1398_maxLoop > 0) {
              state.PR1398_maxLoop--;
              console.warn("Dexie: Workaround for Chrome UnknownError on open()");
              return tryOpenDB();
            }
            break;
          case "VersionError":
            if (nativeVerToOpen > 0) {
              nativeVerToOpen = 0;
              return tryOpenDB();
            }
            break;
        }
        return DexiePromise.reject(err);
      });
    };
    var useSafari14Workaround = typeof navigator !== "undefined" && !!indexedDB2 && indexedDB2 === _global.indexedDB;
    return DexiePromise.race([
      openCanceller,
      (useSafari14Workaround ? idbReady() : DexiePromise.resolve()).then(tryOpenDB)
    ]).then(function() {
      throwIfCancelled();
      state.onReadyBeingFired = [];
      return DexiePromise.resolve(vip(function() {
        return db.on.ready.fire(db.vip);
      })).then(function fireRemainders() {
        if (state.onReadyBeingFired.length > 0) {
          var remainders_1 = state.onReadyBeingFired.reduce(promisableChain, nop);
          state.onReadyBeingFired = [];
          return DexiePromise.resolve(vip(function() {
            return remainders_1(db.vip);
          })).then(fireRemainders);
        }
      });
    }).finally(function() {
      if (state.openCanceller === openCanceller) {
        state.onReadyBeingFired = null;
        state.isBeingOpened = false;
      }
    }).catch(function(err) {
      state.dbOpenError = err;
      try {
        upgradeTransaction && upgradeTransaction.abort();
      } catch (_a4) {
      }
      if (openCanceller === state.openCanceller) {
        db._close();
      }
      return rejection(err);
    }).finally(function() {
      state.openComplete = true;
      resolveDbReady();
    }).then(function() {
      if (wasCreated) {
        var everything_1 = {};
        db.tables.forEach(function(table) {
          table.schema.indexes.forEach(function(idx) {
            if (idx.name)
              everything_1["idb://".concat(db.name, "/").concat(table.name, "/").concat(idx.name)] = new RangeSet(-Infinity, [[[]]]);
          });
          everything_1["idb://".concat(db.name, "/").concat(table.name, "/")] = everything_1["idb://".concat(db.name, "/").concat(table.name, "/:dels")] = new RangeSet(-Infinity, [[[]]]);
        });
        globalEvents(DEXIE_STORAGE_MUTATED_EVENT_NAME).fire(everything_1);
        signalSubscribersNow(everything_1, true);
      }
      return db;
    });
  }
  function awaitIterator(iterator) {
    var callNext = function(result) {
      return iterator.next(result);
    }, doThrow = function(error2) {
      return iterator.throw(error2);
    }, onSuccess = step(callNext), onError = step(doThrow);
    function step(getNext) {
      return function(val) {
        var next = getNext(val), value = next.value;
        return next.done ? value : !value || typeof value.then !== "function" ? isArray2(value) ? Promise.all(value).then(onSuccess, onError) : onSuccess(value) : value.then(onSuccess, onError);
      };
    }
    return step(callNext)();
  }
  function extractTransactionArgs(mode, _tableArgs_, scopeFunc) {
    var i2 = arguments.length;
    if (i2 < 2)
      throw new exceptions.InvalidArgument("Too few arguments");
    var args = new Array(i2 - 1);
    while (--i2)
      args[i2 - 1] = arguments[i2];
    scopeFunc = args.pop();
    var tables = flatten(args);
    return [mode, tables, scopeFunc];
  }
  function enterTransactionScope(db, mode, storeNames, parentTransaction, scopeFunc) {
    return DexiePromise.resolve().then(function() {
      var transless = PSD.transless || PSD;
      var trans = db._createTransaction(mode, storeNames, db._dbSchema, parentTransaction);
      trans.explicit = true;
      var zoneProps = {
        trans,
        transless
      };
      if (parentTransaction) {
        trans.idbtrans = parentTransaction.idbtrans;
      } else {
        try {
          trans.create();
          trans.idbtrans._explicit = true;
          db._state.PR1398_maxLoop = 3;
        } catch (ex) {
          if (ex.name === errnames.InvalidState && db.isOpen() && --db._state.PR1398_maxLoop > 0) {
            console.warn("Dexie: Need to reopen db");
            db.close({ disableAutoOpen: false });
            return db.open().then(function() {
              return enterTransactionScope(db, mode, storeNames, null, scopeFunc);
            });
          }
          return rejection(ex);
        }
      }
      var scopeFuncIsAsync = isAsyncFunction(scopeFunc);
      if (scopeFuncIsAsync) {
        incrementExpectedAwaits();
      }
      var returnValue;
      var promiseFollowed = DexiePromise.follow(function() {
        returnValue = scopeFunc.call(trans, trans);
        if (returnValue) {
          if (scopeFuncIsAsync) {
            var decrementor = decrementExpectedAwaits.bind(null, null);
            returnValue.then(decrementor, decrementor);
          } else if (typeof returnValue.next === "function" && typeof returnValue.throw === "function") {
            returnValue = awaitIterator(returnValue);
          }
        }
      }, zoneProps);
      return (returnValue && typeof returnValue.then === "function" ? DexiePromise.resolve(returnValue).then(function(x) {
        return trans.active ? x : rejection(new exceptions.PrematureCommit("Transaction committed too early. See http://bit.ly/2kdckMn"));
      }) : promiseFollowed.then(function() {
        return returnValue;
      })).then(function(x) {
        if (parentTransaction)
          trans._resolve();
        return trans._completion.then(function() {
          return x;
        });
      }).catch(function(e) {
        trans._reject(e);
        return rejection(e);
      });
    });
  }
  function pad(a, value, count) {
    var result = isArray2(a) ? a.slice() : [a];
    for (var i2 = 0; i2 < count; ++i2)
      result.push(value);
    return result;
  }
  function createVirtualIndexMiddleware(down) {
    return __assign(__assign({}, down), { table: function(tableName) {
      var table = down.table(tableName);
      var schema = table.schema;
      var indexLookup = /* @__PURE__ */ Object.create(null);
      var allVirtualIndexes = [];
      function addVirtualIndexes(keyPath, keyTail, lowLevelIndex) {
        var keyPathAlias = getKeyPathAlias(keyPath);
        var indexList = indexLookup[keyPathAlias] = indexLookup[keyPathAlias] || [];
        var keyLength = keyPath == null ? 0 : typeof keyPath === "string" ? 1 : keyPath.length;
        var isVirtual = keyTail > 0;
        var virtualIndex = __assign(__assign({}, lowLevelIndex), { name: isVirtual ? "".concat(keyPathAlias, "(virtual-from:").concat(lowLevelIndex.name, ")") : lowLevelIndex.name, lowLevelIndex, isVirtual, keyTail, keyLength, extractKey: getKeyExtractor(keyPath), unique: !isVirtual && lowLevelIndex.unique });
        indexList.push(virtualIndex);
        if (!virtualIndex.isPrimaryKey) {
          allVirtualIndexes.push(virtualIndex);
        }
        if (keyLength > 1) {
          var virtualKeyPath = keyLength === 2 ? keyPath[0] : keyPath.slice(0, keyLength - 1);
          addVirtualIndexes(virtualKeyPath, keyTail + 1, lowLevelIndex);
        }
        indexList.sort(function(a, b) {
          return a.keyTail - b.keyTail;
        });
        return virtualIndex;
      }
      var primaryKey = addVirtualIndexes(schema.primaryKey.keyPath, 0, schema.primaryKey);
      indexLookup[":id"] = [primaryKey];
      for (var _i = 0, _a4 = schema.indexes; _i < _a4.length; _i++) {
        var index = _a4[_i];
        addVirtualIndexes(index.keyPath, 0, index);
      }
      function findBestIndex(keyPath) {
        var result2 = indexLookup[getKeyPathAlias(keyPath)];
        return result2 && result2[0];
      }
      function translateRange(range, keyTail) {
        return {
          type: range.type === 1 ? 2 : range.type,
          lower: pad(range.lower, range.lowerOpen ? down.MAX_KEY : down.MIN_KEY, keyTail),
          lowerOpen: true,
          upper: pad(range.upper, range.upperOpen ? down.MIN_KEY : down.MAX_KEY, keyTail),
          upperOpen: true
        };
      }
      function translateRequest(req) {
        var index2 = req.query.index;
        return index2.isVirtual ? __assign(__assign({}, req), { query: {
          index: index2.lowLevelIndex,
          range: translateRange(req.query.range, index2.keyTail)
        } }) : req;
      }
      var result = __assign(__assign({}, table), { schema: __assign(__assign({}, schema), { primaryKey, indexes: allVirtualIndexes, getIndexByKeyPath: findBestIndex }), count: function(req) {
        return table.count(translateRequest(req));
      }, query: function(req) {
        return table.query(translateRequest(req));
      }, openCursor: function(req) {
        var _a5 = req.query.index, keyTail = _a5.keyTail, isVirtual = _a5.isVirtual, keyLength = _a5.keyLength;
        if (!isVirtual)
          return table.openCursor(req);
        function createVirtualCursor(cursor) {
          function _continue(key) {
            key != null ? cursor.continue(pad(key, req.reverse ? down.MAX_KEY : down.MIN_KEY, keyTail)) : req.unique ? cursor.continue(cursor.key.slice(0, keyLength).concat(req.reverse ? down.MIN_KEY : down.MAX_KEY, keyTail)) : cursor.continue();
          }
          var virtualCursor = Object.create(cursor, {
            continue: { value: _continue },
            continuePrimaryKey: {
              value: function(key, primaryKey2) {
                cursor.continuePrimaryKey(pad(key, down.MAX_KEY, keyTail), primaryKey2);
              }
            },
            primaryKey: {
              get: function() {
                return cursor.primaryKey;
              }
            },
            key: {
              get: function() {
                var key = cursor.key;
                return keyLength === 1 ? key[0] : key.slice(0, keyLength);
              }
            },
            value: {
              get: function() {
                return cursor.value;
              }
            }
          });
          return virtualCursor;
        }
        return table.openCursor(translateRequest(req)).then(function(cursor) {
          return cursor && createVirtualCursor(cursor);
        });
      } });
      return result;
    } });
  }
  var virtualIndexMiddleware = {
    stack: "dbcore",
    name: "VirtualIndexMiddleware",
    level: 1,
    create: createVirtualIndexMiddleware
  };
  function getObjectDiff(a, b, rv, prfx) {
    rv = rv || {};
    prfx = prfx || "";
    keys(a).forEach(function(prop) {
      if (!hasOwn(b, prop)) {
        rv[prfx + prop] = void 0;
      } else {
        var ap = a[prop], bp = b[prop];
        if (typeof ap === "object" && typeof bp === "object" && ap && bp) {
          var apTypeName = toStringTag(ap);
          var bpTypeName = toStringTag(bp);
          if (apTypeName !== bpTypeName) {
            rv[prfx + prop] = b[prop];
          } else if (apTypeName === "Object") {
            getObjectDiff(ap, bp, rv, prfx + prop + ".");
          } else if (ap !== bp) {
            rv[prfx + prop] = b[prop];
          }
        } else if (ap !== bp)
          rv[prfx + prop] = b[prop];
      }
    });
    keys(b).forEach(function(prop) {
      if (!hasOwn(a, prop)) {
        rv[prfx + prop] = b[prop];
      }
    });
    return rv;
  }
  function getEffectiveKeys(primaryKey, req) {
    if (req.type === "delete")
      return req.keys;
    return req.keys || req.values.map(primaryKey.extractKey);
  }
  var hooksMiddleware = {
    stack: "dbcore",
    name: "HooksMiddleware",
    level: 2,
    create: function(downCore) {
      return __assign(__assign({}, downCore), { table: function(tableName) {
        var downTable = downCore.table(tableName);
        var primaryKey = downTable.schema.primaryKey;
        var tableMiddleware = __assign(__assign({}, downTable), { mutate: function(req) {
          var dxTrans = PSD.trans;
          var _a4 = dxTrans.table(tableName).hook, deleting = _a4.deleting, creating = _a4.creating, updating = _a4.updating;
          switch (req.type) {
            case "add":
              if (creating.fire === nop)
                break;
              return dxTrans._promise("readwrite", function() {
                return addPutOrDelete(req);
              }, true);
            case "put":
              if (creating.fire === nop && updating.fire === nop)
                break;
              return dxTrans._promise("readwrite", function() {
                return addPutOrDelete(req);
              }, true);
            case "delete":
              if (deleting.fire === nop)
                break;
              return dxTrans._promise("readwrite", function() {
                return addPutOrDelete(req);
              }, true);
            case "deleteRange":
              if (deleting.fire === nop)
                break;
              return dxTrans._promise("readwrite", function() {
                return deleteRange(req);
              }, true);
          }
          return downTable.mutate(req);
          function addPutOrDelete(req2) {
            var dxTrans2 = PSD.trans;
            var keys2 = req2.keys || getEffectiveKeys(primaryKey, req2);
            if (!keys2)
              throw new Error("Keys missing");
            req2 = req2.type === "add" || req2.type === "put" ? __assign(__assign({}, req2), { keys: keys2 }) : __assign({}, req2);
            if (req2.type !== "delete")
              req2.values = __spreadArray([], req2.values, true);
            if (req2.keys)
              req2.keys = __spreadArray([], req2.keys, true);
            return getExistingValues(downTable, req2, keys2).then(function(existingValues) {
              var contexts = keys2.map(function(key, i2) {
                var existingValue = existingValues[i2];
                var ctx = { onerror: null, onsuccess: null };
                if (req2.type === "delete") {
                  deleting.fire.call(ctx, key, existingValue, dxTrans2);
                } else if (req2.type === "add" || existingValue === void 0) {
                  var generatedPrimaryKey = creating.fire.call(ctx, key, req2.values[i2], dxTrans2);
                  if (key == null && generatedPrimaryKey != null) {
                    key = generatedPrimaryKey;
                    req2.keys[i2] = key;
                    if (!primaryKey.outbound) {
                      setByKeyPath(req2.values[i2], primaryKey.keyPath, key);
                    }
                  }
                } else {
                  var objectDiff = getObjectDiff(existingValue, req2.values[i2]);
                  var additionalChanges_1 = updating.fire.call(ctx, objectDiff, key, existingValue, dxTrans2);
                  if (additionalChanges_1) {
                    var requestedValue_1 = req2.values[i2];
                    Object.keys(additionalChanges_1).forEach(function(keyPath) {
                      if (hasOwn(requestedValue_1, keyPath)) {
                        requestedValue_1[keyPath] = additionalChanges_1[keyPath];
                      } else {
                        setByKeyPath(requestedValue_1, keyPath, additionalChanges_1[keyPath]);
                      }
                    });
                  }
                }
                return ctx;
              });
              return downTable.mutate(req2).then(function(_a5) {
                var failures = _a5.failures, results = _a5.results, numFailures = _a5.numFailures, lastResult = _a5.lastResult;
                for (var i2 = 0; i2 < keys2.length; ++i2) {
                  var primKey = results ? results[i2] : keys2[i2];
                  var ctx = contexts[i2];
                  if (primKey == null) {
                    ctx.onerror && ctx.onerror(failures[i2]);
                  } else {
                    ctx.onsuccess && ctx.onsuccess(
                      req2.type === "put" && existingValues[i2] ? req2.values[i2] : primKey
                    );
                  }
                }
                return { failures, results, numFailures, lastResult };
              }).catch(function(error2) {
                contexts.forEach(function(ctx) {
                  return ctx.onerror && ctx.onerror(error2);
                });
                return Promise.reject(error2);
              });
            });
          }
          function deleteRange(req2) {
            return deleteNextChunk(req2.trans, req2.range, 1e4);
          }
          function deleteNextChunk(trans, range, limit) {
            return downTable.query({
              trans,
              values: false,
              query: { index: primaryKey, range },
              limit
            }).then(function(_a5) {
              var result = _a5.result;
              return addPutOrDelete({
                type: "delete",
                keys: result,
                trans
              }).then(function(res) {
                if (res.numFailures > 0)
                  return Promise.reject(res.failures[0]);
                if (result.length < limit) {
                  return {
                    failures: [],
                    numFailures: 0,
                    lastResult: void 0
                  };
                } else {
                  return deleteNextChunk(trans, __assign(__assign({}, range), { lower: result[result.length - 1], lowerOpen: true }), limit);
                }
              });
            });
          }
        } });
        return tableMiddleware;
      } });
    }
  };
  function getExistingValues(table, req, effectiveKeys) {
    return req.type === "add" ? Promise.resolve([]) : table.getMany({
      trans: req.trans,
      keys: effectiveKeys,
      cache: "immutable"
    });
  }
  function getFromTransactionCache(keys2, cache2, clone2) {
    try {
      if (!cache2)
        return null;
      if (cache2.keys.length < keys2.length)
        return null;
      var result = [];
      for (var i2 = 0, j = 0; i2 < cache2.keys.length && j < keys2.length; ++i2) {
        if (cmp(cache2.keys[i2], keys2[j]) !== 0)
          continue;
        result.push(clone2 ? deepClone(cache2.values[i2]) : cache2.values[i2]);
        ++j;
      }
      return result.length === keys2.length ? result : null;
    } catch (_a4) {
      return null;
    }
  }
  var cacheExistingValuesMiddleware = {
    stack: "dbcore",
    level: -1,
    create: function(core) {
      return {
        table: function(tableName) {
          var table = core.table(tableName);
          return __assign(__assign({}, table), { getMany: function(req) {
            if (!req.cache) {
              return table.getMany(req);
            }
            var cachedResult = getFromTransactionCache(req.keys, req.trans["_cache"], req.cache === "clone");
            if (cachedResult) {
              return DexiePromise.resolve(cachedResult);
            }
            return table.getMany(req).then(function(res) {
              req.trans["_cache"] = {
                keys: req.keys,
                values: req.cache === "clone" ? deepClone(res) : res
              };
              return res;
            });
          }, mutate: function(req) {
            if (req.type !== "add")
              req.trans["_cache"] = null;
            return table.mutate(req);
          } });
        }
      };
    }
  };
  function isCachableContext(ctx, table) {
    return ctx.trans.mode === "readonly" && !!ctx.subscr && !ctx.trans.explicit && ctx.trans.db._options.cache !== "disabled" && !table.schema.primaryKey.outbound;
  }
  function isCachableRequest(type2, req) {
    switch (type2) {
      case "query":
        return req.values && !req.unique;
      case "get":
        return false;
      case "getMany":
        return false;
      case "count":
        return false;
      case "openCursor":
        return false;
    }
  }
  var observabilityMiddleware = {
    stack: "dbcore",
    level: 0,
    name: "Observability",
    create: function(core) {
      var dbName = core.schema.name;
      var FULL_RANGE = new RangeSet(core.MIN_KEY, core.MAX_KEY);
      return __assign(__assign({}, core), { transaction: function(stores, mode, options3) {
        if (PSD.subscr && mode !== "readonly") {
          throw new exceptions.ReadOnly("Readwrite transaction in liveQuery context. Querier source: ".concat(PSD.querier));
        }
        return core.transaction(stores, mode, options3);
      }, table: function(tableName) {
        var table = core.table(tableName);
        var schema = table.schema;
        var primaryKey = schema.primaryKey, indexes = schema.indexes;
        var extractKey = primaryKey.extractKey, outbound = primaryKey.outbound;
        var indexesWithAutoIncPK = primaryKey.autoIncrement && indexes.filter(function(index) {
          return index.compound && index.keyPath.includes(primaryKey.keyPath);
        });
        var tableClone = __assign(__assign({}, table), { mutate: function(req) {
          var _a4, _b;
          var trans = req.trans;
          var mutatedParts = req.mutatedParts || (req.mutatedParts = {});
          var getRangeSet = function(indexName) {
            var part = "idb://".concat(dbName, "/").concat(tableName, "/").concat(indexName);
            return mutatedParts[part] || (mutatedParts[part] = new RangeSet());
          };
          var pkRangeSet = getRangeSet("");
          var delsRangeSet = getRangeSet(":dels");
          var type2 = req.type;
          var _c = req.type === "deleteRange" ? [req.range] : req.type === "delete" ? [req.keys] : req.values.length < 50 ? [
            getEffectiveKeys(primaryKey, req).filter(function(id2) {
              return id2 != null;
            }),
            req.values
          ] : [], keys2 = _c[0], newObjs = _c[1];
          var oldCache = req.trans["_cache"];
          if (isArray2(keys2)) {
            pkRangeSet.addKeys(keys2);
            var oldObjs = type2 === "delete" || keys2.length === newObjs.length ? getFromTransactionCache(keys2, oldCache) : null;
            if (!oldObjs) {
              delsRangeSet.addKeys(keys2);
            }
            if (oldObjs || newObjs) {
              trackAffectedIndexes(getRangeSet, schema, oldObjs, newObjs);
            }
          } else if (keys2) {
            var range = {
              from: (_a4 = keys2.lower) !== null && _a4 !== void 0 ? _a4 : core.MIN_KEY,
              to: (_b = keys2.upper) !== null && _b !== void 0 ? _b : core.MAX_KEY
            };
            delsRangeSet.add(range);
            pkRangeSet.add(range);
          } else {
            pkRangeSet.add(FULL_RANGE);
            delsRangeSet.add(FULL_RANGE);
            schema.indexes.forEach(function(idx) {
              return getRangeSet(idx.name).add(FULL_RANGE);
            });
          }
          return table.mutate(req).then(function(res) {
            if (keys2 && (req.type === "add" || req.type === "put")) {
              pkRangeSet.addKeys(res.results);
              if (indexesWithAutoIncPK) {
                indexesWithAutoIncPK.forEach(function(idx) {
                  var idxVals = req.values.map(function(v) {
                    return idx.extractKey(v);
                  });
                  var pkPos = idx.keyPath.findIndex(function(prop) {
                    return prop === primaryKey.keyPath;
                  });
                  for (var i2 = 0, len = res.results.length; i2 < len; ++i2) {
                    idxVals[i2][pkPos] = res.results[i2];
                  }
                  getRangeSet(idx.name).addKeys(idxVals);
                });
              }
            }
            trans.mutatedParts = extendObservabilitySet(trans.mutatedParts || {}, mutatedParts);
            return res;
          });
        } });
        var getRange = function(_a4) {
          var _b, _c;
          var _d = _a4.query, index = _d.index, range = _d.range;
          return [
            index,
            new RangeSet((_b = range.lower) !== null && _b !== void 0 ? _b : core.MIN_KEY, (_c = range.upper) !== null && _c !== void 0 ? _c : core.MAX_KEY)
          ];
        };
        var readSubscribers = {
          get: function(req) {
            return [primaryKey, new RangeSet(req.key)];
          },
          getMany: function(req) {
            return [primaryKey, new RangeSet().addKeys(req.keys)];
          },
          count: getRange,
          query: getRange,
          openCursor: getRange
        };
        keys(readSubscribers).forEach(function(method) {
          tableClone[method] = function(req) {
            var subscr = PSD.subscr;
            var isLiveQuery = !!subscr;
            var cachable = isCachableContext(PSD, table) && isCachableRequest(method, req);
            var obsSet = cachable ? req.obsSet = {} : subscr;
            if (isLiveQuery) {
              var getRangeSet = function(indexName) {
                var part = "idb://".concat(dbName, "/").concat(tableName, "/").concat(indexName);
                return obsSet[part] || (obsSet[part] = new RangeSet());
              };
              var pkRangeSet_1 = getRangeSet("");
              var delsRangeSet_1 = getRangeSet(":dels");
              var _a4 = readSubscribers[method](req), queriedIndex = _a4[0], queriedRanges = _a4[1];
              if (method === "query" && queriedIndex.isPrimaryKey && !req.values) {
                delsRangeSet_1.add(queriedRanges);
              } else {
                getRangeSet(queriedIndex.name || "").add(queriedRanges);
              }
              if (!queriedIndex.isPrimaryKey) {
                if (method === "count") {
                  delsRangeSet_1.add(FULL_RANGE);
                } else {
                  var keysPromise_1 = method === "query" && outbound && req.values && table.query(__assign(__assign({}, req), { values: false }));
                  return table[method].apply(this, arguments).then(function(res) {
                    if (method === "query") {
                      if (outbound && req.values) {
                        return keysPromise_1.then(function(_a5) {
                          var resultingKeys = _a5.result;
                          pkRangeSet_1.addKeys(resultingKeys);
                          return res;
                        });
                      }
                      var pKeys = req.values ? res.result.map(extractKey) : res.result;
                      if (req.values) {
                        pkRangeSet_1.addKeys(pKeys);
                      } else {
                        delsRangeSet_1.addKeys(pKeys);
                      }
                    } else if (method === "openCursor") {
                      var cursor_1 = res;
                      var wantValues_1 = req.values;
                      return cursor_1 && Object.create(cursor_1, {
                        key: {
                          get: function() {
                            delsRangeSet_1.addKey(cursor_1.primaryKey);
                            return cursor_1.key;
                          }
                        },
                        primaryKey: {
                          get: function() {
                            var pkey = cursor_1.primaryKey;
                            delsRangeSet_1.addKey(pkey);
                            return pkey;
                          }
                        },
                        value: {
                          get: function() {
                            wantValues_1 && pkRangeSet_1.addKey(cursor_1.primaryKey);
                            return cursor_1.value;
                          }
                        }
                      });
                    }
                    return res;
                  });
                }
              }
            }
            return table[method].apply(this, arguments);
          };
        });
        return tableClone;
      } });
    }
  };
  function trackAffectedIndexes(getRangeSet, schema, oldObjs, newObjs) {
    function addAffectedIndex(ix) {
      var rangeSet = getRangeSet(ix.name || "");
      function extractKey(obj) {
        return obj != null ? ix.extractKey(obj) : null;
      }
      var addKeyOrKeys = function(key) {
        return ix.multiEntry && isArray2(key) ? key.forEach(function(key2) {
          return rangeSet.addKey(key2);
        }) : rangeSet.addKey(key);
      };
      (oldObjs || newObjs).forEach(function(_, i2) {
        var oldKey = oldObjs && extractKey(oldObjs[i2]);
        var newKey = newObjs && extractKey(newObjs[i2]);
        if (cmp(oldKey, newKey) !== 0) {
          if (oldKey != null)
            addKeyOrKeys(oldKey);
          if (newKey != null)
            addKeyOrKeys(newKey);
        }
      });
    }
    schema.indexes.forEach(addAffectedIndex);
  }
  function adjustOptimisticFromFailures(tblCache, req, res) {
    if (res.numFailures === 0)
      return req;
    if (req.type === "deleteRange") {
      return null;
    }
    var numBulkOps = req.keys ? req.keys.length : "values" in req && req.values ? req.values.length : 1;
    if (res.numFailures === numBulkOps) {
      return null;
    }
    var clone2 = __assign({}, req);
    if (isArray2(clone2.keys)) {
      clone2.keys = clone2.keys.filter(function(_, i2) {
        return !(i2 in res.failures);
      });
    }
    if ("values" in clone2 && isArray2(clone2.values)) {
      clone2.values = clone2.values.filter(function(_, i2) {
        return !(i2 in res.failures);
      });
    }
    return clone2;
  }
  function isAboveLower(key, range) {
    return range.lower === void 0 ? true : range.lowerOpen ? cmp(key, range.lower) > 0 : cmp(key, range.lower) >= 0;
  }
  function isBelowUpper(key, range) {
    return range.upper === void 0 ? true : range.upperOpen ? cmp(key, range.upper) < 0 : cmp(key, range.upper) <= 0;
  }
  function isWithinRange(key, range) {
    return isAboveLower(key, range) && isBelowUpper(key, range);
  }
  function applyOptimisticOps(result, req, ops, table, cacheEntry, immutable) {
    if (!ops || ops.length === 0)
      return result;
    var index = req.query.index;
    var multiEntry = index.multiEntry;
    var queryRange = req.query.range;
    var primaryKey = table.schema.primaryKey;
    var extractPrimKey = primaryKey.extractKey;
    var extractIndex = index.extractKey;
    var extractLowLevelIndex = (index.lowLevelIndex || index).extractKey;
    var finalResult = ops.reduce(function(result2, op) {
      var modifedResult = result2;
      var includedValues = [];
      if (op.type === "add" || op.type === "put") {
        var includedPKs = new RangeSet();
        for (var i2 = op.values.length - 1; i2 >= 0; --i2) {
          var value = op.values[i2];
          var pk = extractPrimKey(value);
          if (includedPKs.hasKey(pk))
            continue;
          var key = extractIndex(value);
          if (multiEntry && isArray2(key) ? key.some(function(k) {
            return isWithinRange(k, queryRange);
          }) : isWithinRange(key, queryRange)) {
            includedPKs.addKey(pk);
            includedValues.push(value);
          }
        }
      }
      switch (op.type) {
        case "add": {
          var existingKeys_1 = new RangeSet().addKeys(req.values ? result2.map(function(v) {
            return extractPrimKey(v);
          }) : result2);
          modifedResult = result2.concat(req.values ? includedValues.filter(function(v) {
            var key2 = extractPrimKey(v);
            if (existingKeys_1.hasKey(key2))
              return false;
            existingKeys_1.addKey(key2);
            return true;
          }) : includedValues.map(function(v) {
            return extractPrimKey(v);
          }).filter(function(k) {
            if (existingKeys_1.hasKey(k))
              return false;
            existingKeys_1.addKey(k);
            return true;
          }));
          break;
        }
        case "put": {
          var keySet_1 = new RangeSet().addKeys(op.values.map(function(v) {
            return extractPrimKey(v);
          }));
          modifedResult = result2.filter(
            function(item) {
              return !keySet_1.hasKey(req.values ? extractPrimKey(item) : item);
            }
          ).concat(
            req.values ? includedValues : includedValues.map(function(v) {
              return extractPrimKey(v);
            })
          );
          break;
        }
        case "delete":
          var keysToDelete_1 = new RangeSet().addKeys(op.keys);
          modifedResult = result2.filter(function(item) {
            return !keysToDelete_1.hasKey(req.values ? extractPrimKey(item) : item);
          });
          break;
        case "deleteRange":
          var range_1 = op.range;
          modifedResult = result2.filter(function(item) {
            return !isWithinRange(extractPrimKey(item), range_1);
          });
          break;
      }
      return modifedResult;
    }, result);
    if (finalResult === result)
      return result;
    var sorter = function(a, b) {
      return cmp(extractLowLevelIndex(a), extractLowLevelIndex(b)) || cmp(extractPrimKey(a), extractPrimKey(b));
    };
    finalResult.sort(req.direction === "prev" || req.direction === "prevunique" ? function(a, b) {
      return sorter(b, a);
    } : sorter);
    if (req.limit && req.limit < Infinity) {
      if (finalResult.length > req.limit) {
        finalResult.length = req.limit;
      } else if (result.length === req.limit && finalResult.length < req.limit) {
        cacheEntry.dirty = true;
      }
    }
    return immutable ? Object.freeze(finalResult) : finalResult;
  }
  function areRangesEqual(r1, r2) {
    return cmp(r1.lower, r2.lower) === 0 && cmp(r1.upper, r2.upper) === 0 && !!r1.lowerOpen === !!r2.lowerOpen && !!r1.upperOpen === !!r2.upperOpen;
  }
  function compareLowers(lower1, lower2, lowerOpen1, lowerOpen2) {
    if (lower1 === void 0)
      return lower2 !== void 0 ? -1 : 0;
    if (lower2 === void 0)
      return 1;
    var c = cmp(lower1, lower2);
    if (c === 0) {
      if (lowerOpen1 && lowerOpen2)
        return 0;
      if (lowerOpen1)
        return 1;
      if (lowerOpen2)
        return -1;
    }
    return c;
  }
  function compareUppers(upper1, upper2, upperOpen1, upperOpen2) {
    if (upper1 === void 0)
      return upper2 !== void 0 ? 1 : 0;
    if (upper2 === void 0)
      return -1;
    var c = cmp(upper1, upper2);
    if (c === 0) {
      if (upperOpen1 && upperOpen2)
        return 0;
      if (upperOpen1)
        return -1;
      if (upperOpen2)
        return 1;
    }
    return c;
  }
  function isSuperRange(r1, r2) {
    return compareLowers(r1.lower, r2.lower, r1.lowerOpen, r2.lowerOpen) <= 0 && compareUppers(r1.upper, r2.upper, r1.upperOpen, r2.upperOpen) >= 0;
  }
  function findCompatibleQuery(dbName, tableName, type2, req) {
    var _a4;
    var tblCache = cache["idb://".concat(dbName, "/").concat(tableName)];
    if (!tblCache)
      return [];
    var queries = tblCache.queries[type2];
    if (!queries)
      return [null, false, tblCache, null];
    var indexName = req.query ? req.query.index.name : null;
    var entries = queries[indexName || ""];
    if (!entries)
      return [null, false, tblCache, null];
    switch (type2) {
      case "query":
        var reqDirection_1 = (_a4 = req.direction) !== null && _a4 !== void 0 ? _a4 : "next";
        var equalEntry = entries.find(function(entry) {
          var _a5;
          return entry.req.limit === req.limit && entry.req.values === req.values && ((_a5 = entry.req.direction) !== null && _a5 !== void 0 ? _a5 : "next") === reqDirection_1 && areRangesEqual(entry.req.query.range, req.query.range);
        });
        if (equalEntry)
          return [
            equalEntry,
            true,
            tblCache,
            entries
          ];
        var superEntry = entries.find(function(entry) {
          var _a5;
          var limit = "limit" in entry.req ? entry.req.limit : Infinity;
          return limit >= req.limit && ((_a5 = entry.req.direction) !== null && _a5 !== void 0 ? _a5 : "next") === reqDirection_1 && (req.values ? entry.req.values : true) && isSuperRange(entry.req.query.range, req.query.range);
        });
        return [superEntry, false, tblCache, entries];
      case "count":
        var countQuery = entries.find(function(entry) {
          return areRangesEqual(entry.req.query.range, req.query.range);
        });
        return [countQuery, !!countQuery, tblCache, entries];
    }
  }
  function subscribeToCacheEntry(cacheEntry, container, requery, signal) {
    cacheEntry.subscribers.add(requery);
    signal.addEventListener("abort", function() {
      cacheEntry.subscribers.delete(requery);
      if (cacheEntry.subscribers.size === 0) {
        enqueForDeletion(cacheEntry, container);
      }
    });
  }
  function enqueForDeletion(cacheEntry, container) {
    setTimeout(function() {
      if (cacheEntry.subscribers.size === 0) {
        delArrayItem(container, cacheEntry);
      }
    }, 3e3);
  }
  var cacheMiddleware = {
    stack: "dbcore",
    level: 0,
    name: "Cache",
    create: function(core) {
      var dbName = core.schema.name;
      var coreMW = __assign(__assign({}, core), { transaction: function(stores, mode, options3) {
        var idbtrans = core.transaction(stores, mode, options3);
        if (mode === "readwrite") {
          var ac_1 = new AbortController();
          var signal = ac_1.signal;
          var endTransaction = function(wasCommitted) {
            return function() {
              ac_1.abort();
              if (mode === "readwrite") {
                var affectedSubscribers_1 = /* @__PURE__ */ new Set();
                for (var _i = 0, stores_1 = stores; _i < stores_1.length; _i++) {
                  var storeName = stores_1[_i];
                  var tblCache = cache["idb://".concat(dbName, "/").concat(storeName)];
                  if (tblCache) {
                    var table = core.table(storeName);
                    var ops = tblCache.optimisticOps.filter(function(op) {
                      return op.trans === idbtrans;
                    });
                    if (idbtrans._explicit && wasCommitted && idbtrans.mutatedParts) {
                      for (var _a4 = 0, _b = Object.values(tblCache.queries.query); _a4 < _b.length; _a4++) {
                        var entries = _b[_a4];
                        for (var _c = 0, _d = entries.slice(); _c < _d.length; _c++) {
                          var entry = _d[_c];
                          if (obsSetsOverlap(entry.obsSet, idbtrans.mutatedParts)) {
                            delArrayItem(entries, entry);
                            entry.subscribers.forEach(function(requery) {
                              return affectedSubscribers_1.add(requery);
                            });
                          }
                        }
                      }
                    } else if (ops.length > 0) {
                      tblCache.optimisticOps = tblCache.optimisticOps.filter(function(op) {
                        return op.trans !== idbtrans;
                      });
                      for (var _e = 0, _f = Object.values(tblCache.queries.query); _e < _f.length; _e++) {
                        var entries = _f[_e];
                        for (var _g = 0, _h = entries.slice(); _g < _h.length; _g++) {
                          var entry = _h[_g];
                          if (entry.res != null && idbtrans.mutatedParts) {
                            if (wasCommitted && !entry.dirty) {
                              var freezeResults = Object.isFrozen(entry.res);
                              var modRes = applyOptimisticOps(entry.res, entry.req, ops, table, entry, freezeResults);
                              if (entry.dirty) {
                                delArrayItem(entries, entry);
                                entry.subscribers.forEach(function(requery) {
                                  return affectedSubscribers_1.add(requery);
                                });
                              } else if (modRes !== entry.res) {
                                entry.res = modRes;
                                entry.promise = DexiePromise.resolve({
                                  result: modRes
                                });
                              }
                            } else {
                              if (entry.dirty) {
                                delArrayItem(entries, entry);
                              }
                              entry.subscribers.forEach(function(requery) {
                                return affectedSubscribers_1.add(requery);
                              });
                            }
                          }
                        }
                      }
                    }
                  }
                }
                affectedSubscribers_1.forEach(function(requery) {
                  return requery();
                });
              }
            };
          };
          idbtrans.addEventListener("abort", endTransaction(false), {
            signal
          });
          idbtrans.addEventListener("error", endTransaction(false), {
            signal
          });
          idbtrans.addEventListener("complete", endTransaction(true), {
            signal
          });
        }
        return idbtrans;
      }, table: function(tableName) {
        var downTable = core.table(tableName);
        var primKey = downTable.schema.primaryKey;
        var tableMW = __assign(__assign({}, downTable), { mutate: function(req) {
          var trans = PSD.trans;
          if (primKey.outbound || trans.db._options.cache === "disabled" || trans.explicit || trans.idbtrans.mode !== "readwrite") {
            return downTable.mutate(req);
          }
          var tblCache = cache["idb://".concat(dbName, "/").concat(tableName)];
          if (!tblCache)
            return downTable.mutate(req);
          var promise = downTable.mutate(req);
          if ((req.type === "add" || req.type === "put") && (req.values.length >= 50 || getEffectiveKeys(primKey, req).some(function(key) {
            return key == null;
          }))) {
            promise.then(function(res) {
              var reqWithResolvedKeys = __assign(__assign({}, req), { values: req.values.map(function(value, i2) {
                var _a4;
                if (res.failures[i2])
                  return value;
                var valueWithKey = ((_a4 = primKey.keyPath) === null || _a4 === void 0 ? void 0 : _a4.includes(".")) ? deepClone(value) : __assign({}, value);
                setByKeyPath(valueWithKey, primKey.keyPath, res.results[i2]);
                return valueWithKey;
              }) });
              var adjustedReq = adjustOptimisticFromFailures(tblCache, reqWithResolvedKeys, res);
              tblCache.optimisticOps.push(adjustedReq);
              queueMicrotask(function() {
                return req.mutatedParts && signalSubscribersLazily(req.mutatedParts);
              });
            });
          } else {
            tblCache.optimisticOps.push(req);
            req.mutatedParts && signalSubscribersLazily(req.mutatedParts);
            promise.then(function(res) {
              if (res.numFailures > 0) {
                delArrayItem(tblCache.optimisticOps, req);
                var adjustedReq = adjustOptimisticFromFailures(tblCache, req, res);
                if (adjustedReq) {
                  tblCache.optimisticOps.push(adjustedReq);
                }
                req.mutatedParts && signalSubscribersLazily(req.mutatedParts);
              }
            });
            promise.catch(function() {
              delArrayItem(tblCache.optimisticOps, req);
              req.mutatedParts && signalSubscribersLazily(req.mutatedParts);
            });
          }
          return promise;
        }, query: function(req) {
          var _a4;
          if (!isCachableContext(PSD, downTable) || !isCachableRequest("query", req))
            return downTable.query(req);
          var freezeResults = ((_a4 = PSD.trans) === null || _a4 === void 0 ? void 0 : _a4.db._options.cache) === "immutable";
          var _b = PSD, requery = _b.requery, signal = _b.signal;
          var _c = findCompatibleQuery(dbName, tableName, "query", req), cacheEntry = _c[0], exactMatch = _c[1], tblCache = _c[2], container = _c[3];
          if (cacheEntry && exactMatch) {
            cacheEntry.obsSet = req.obsSet;
          } else {
            var promise = downTable.query(req).then(function(res) {
              var result = res.result;
              if (cacheEntry)
                cacheEntry.res = result;
              if (freezeResults) {
                for (var i2 = 0, l = result.length; i2 < l; ++i2) {
                  Object.freeze(result[i2]);
                }
                Object.freeze(result);
              }
              return res;
            }).catch(function(error2) {
              if (container && cacheEntry)
                delArrayItem(container, cacheEntry);
              return Promise.reject(error2);
            });
            cacheEntry = {
              obsSet: req.obsSet,
              promise,
              subscribers: /* @__PURE__ */ new Set(),
              type: "query",
              req,
              dirty: false
            };
            if (container) {
              container.push(cacheEntry);
            } else {
              container = [cacheEntry];
              if (!tblCache) {
                tblCache = cache["idb://".concat(dbName, "/").concat(tableName)] = {
                  queries: {
                    query: {},
                    count: {}
                  },
                  objs: /* @__PURE__ */ new Map(),
                  optimisticOps: [],
                  unsignaledParts: {}
                };
              }
              tblCache.queries.query[req.query.index.name || ""] = container;
            }
          }
          subscribeToCacheEntry(cacheEntry, container, requery, signal);
          return cacheEntry.promise.then(function(res) {
            var result = applyOptimisticOps(res.result, req, tblCache === null || tblCache === void 0 ? void 0 : tblCache.optimisticOps, downTable, cacheEntry, freezeResults);
            return {
              result: freezeResults ? result : deepClone(result)
            };
          });
        } });
        return tableMW;
      } });
      return coreMW;
    }
  };
  function vipify(target, vipDb) {
    return new Proxy(target, {
      get: function(target2, prop, receiver) {
        if (prop === "db")
          return vipDb;
        return Reflect.get(target2, prop, receiver);
      }
    });
  }
  var Dexie$1 = (function() {
    function Dexie2(name, options3) {
      var _this = this;
      this._middlewares = {};
      this.verno = 0;
      var deps = Dexie2.dependencies;
      this._options = options3 = __assign({
        addons: Dexie2.addons,
        autoOpen: true,
        indexedDB: deps.indexedDB,
        IDBKeyRange: deps.IDBKeyRange,
        cache: "cloned",
        maxConnections: DEFAULT_MAX_CONNECTIONS
      }, options3);
      this._deps = {
        indexedDB: options3.indexedDB,
        IDBKeyRange: options3.IDBKeyRange
      };
      var addons = options3.addons;
      this._dbSchema = {};
      this._versions = [];
      this._storeNames = [];
      this._allTables = {};
      this.idbdb = null;
      this._novip = this;
      var state = {
        dbOpenError: null,
        isBeingOpened: false,
        onReadyBeingFired: null,
        openComplete: false,
        dbReadyResolve: nop,
        dbReadyPromise: null,
        cancelOpen: nop,
        openCanceller: null,
        autoSchema: true,
        PR1398_maxLoop: 3,
        autoOpen: options3.autoOpen
      };
      state.dbReadyPromise = new DexiePromise(function(resolve) {
        state.dbReadyResolve = resolve;
      });
      state.openCanceller = new DexiePromise(function(_, reject) {
        state.cancelOpen = reject;
      });
      this._state = state;
      this.name = name;
      this.on = Events(this, "populate", "blocked", "versionchange", "close", {
        ready: [promisableChain, nop]
      });
      this.once = function(event2, callback) {
        var fn = function() {
          var args = [];
          for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
          }
          _this.on(event2).unsubscribe(fn);
          callback.apply(_this, args);
        };
        return _this.on(event2, fn);
      };
      this.on.ready.subscribe = override(this.on.ready.subscribe, function(subscribe) {
        return function(subscriber, bSticky) {
          Dexie2.vip(function() {
            var state2 = _this._state;
            if (state2.openComplete) {
              if (!state2.dbOpenError)
                DexiePromise.resolve().then(subscriber);
              if (bSticky)
                subscribe(subscriber);
            } else if (state2.onReadyBeingFired) {
              state2.onReadyBeingFired.push(subscriber);
              if (bSticky)
                subscribe(subscriber);
            } else {
              subscribe(subscriber);
              var db_1 = _this;
              if (!bSticky)
                subscribe(function unsubscribe() {
                  db_1.on.ready.unsubscribe(subscriber);
                  db_1.on.ready.unsubscribe(unsubscribe);
                });
            }
          });
        };
      });
      this.Collection = createCollectionConstructor(this);
      this.Table = createTableConstructor(this);
      this.Transaction = createTransactionConstructor(this);
      this.Version = createVersionConstructor(this);
      this.WhereClause = createWhereClauseConstructor(this);
      this.on("versionchange", function(ev) {
        if (ev.newVersion > 0)
          console.warn("Another connection wants to upgrade database '".concat(_this.name, "'. Closing db now to resume the upgrade."));
        else
          console.warn("Another connection wants to delete database '".concat(_this.name, "'. Closing db now to resume the delete request."));
        _this.close({ disableAutoOpen: false });
      });
      this.on("blocked", function(ev) {
        if (!ev.newVersion || ev.newVersion < ev.oldVersion)
          console.warn("Dexie.delete('".concat(_this.name, "') was blocked"));
        else
          console.warn("Upgrade '".concat(_this.name, "' blocked by other connection holding version ").concat(ev.oldVersion / 10));
      });
      this._maxKey = getMaxKey(options3.IDBKeyRange);
      this._createTransaction = function(mode, storeNames, dbschema, parentTransaction) {
        return new _this.Transaction(mode, storeNames, dbschema, _this._options.chromeTransactionDurability, parentTransaction);
      };
      this._fireOnBlocked = function(ev) {
        _this.on("blocked").fire(ev);
        connections.toArray().filter(function(c) {
          return c.name === _this.name && c !== _this && !c._state.vcFired;
        }).map(function(c) {
          return c.on("versionchange").fire(ev);
        });
      };
      this.use(cacheExistingValuesMiddleware);
      this.use(cacheMiddleware);
      this.use(observabilityMiddleware);
      this.use(virtualIndexMiddleware);
      this.use(hooksMiddleware);
      var vipDB = new Proxy(this, {
        get: function(_, prop, receiver) {
          if (prop === "_vip")
            return true;
          if (prop === "table")
            return function(tableName) {
              return vipify(_this.table(tableName), vipDB);
            };
          var rv = Reflect.get(_, prop, receiver);
          if (rv instanceof Table)
            return vipify(rv, vipDB);
          if (prop === "tables")
            return rv.map(function(t) {
              return vipify(t, vipDB);
            });
          if (prop === "_createTransaction")
            return function() {
              var tx = rv.apply(this, arguments);
              return vipify(tx, vipDB);
            };
          return rv;
        }
      });
      this.vip = vipDB;
      addons.forEach(function(addon) {
        return addon(_this);
      });
    }
    Dexie2.prototype.version = function(versionNumber) {
      if (isNaN(versionNumber) || versionNumber < 0.1)
        throw new exceptions.Type("Given version is not a positive number");
      versionNumber = Math.round(versionNumber * 10) / 10;
      if (this.idbdb || this._state.isBeingOpened)
        throw new exceptions.Schema("Cannot add version when database is open");
      this.verno = Math.max(this.verno, versionNumber);
      var versions = this._versions;
      var versionInstance = versions.filter(function(v) {
        return v._cfg.version === versionNumber;
      })[0];
      if (versionInstance)
        return versionInstance;
      versionInstance = new this.Version(versionNumber);
      versions.push(versionInstance);
      versions.sort(lowerVersionFirst);
      versionInstance.stores({});
      this._state.autoSchema = false;
      return versionInstance;
    };
    Dexie2.prototype._whenReady = function(fn) {
      var _this = this;
      return this.idbdb && (this._state.openComplete || PSD.letThrough || this._vip) ? fn() : new DexiePromise(function(resolve, reject) {
        if (_this._state.openComplete) {
          return reject(new exceptions.DatabaseClosed(_this._state.dbOpenError));
        }
        if (!_this._state.isBeingOpened) {
          if (!_this._state.autoOpen) {
            reject(new exceptions.DatabaseClosed());
            return;
          }
          _this.open().catch(nop);
        }
        _this._state.dbReadyPromise.then(resolve, reject);
      }).then(fn);
    };
    Dexie2.prototype.use = function(_a4) {
      var stack = _a4.stack, create = _a4.create, level = _a4.level, name = _a4.name;
      if (name)
        this.unuse({ stack, name });
      var middlewares = this._middlewares[stack] || (this._middlewares[stack] = []);
      middlewares.push({
        stack,
        create,
        level: level == null ? 10 : level,
        name
      });
      middlewares.sort(function(a, b) {
        return a.level - b.level;
      });
      return this;
    };
    Dexie2.prototype.unuse = function(_a4) {
      var stack = _a4.stack, name = _a4.name, create = _a4.create;
      if (stack && this._middlewares[stack]) {
        this._middlewares[stack] = this._middlewares[stack].filter(function(mw) {
          return create ? mw.create !== create : name ? mw.name !== name : false;
        });
      }
      return this;
    };
    Dexie2.prototype.open = function() {
      var _this = this;
      return usePSD(
        globalPSD,
        function() {
          return dexieOpen(_this);
        }
      );
    };
    Dexie2.prototype._close = function() {
      this.on.close.fire(new CustomEvent("close"));
      var state = this._state;
      connections.remove(this);
      if (this.idbdb) {
        try {
          this.idbdb.close();
        } catch (e) {
        }
        this.idbdb = null;
      }
      if (!state.isBeingOpened) {
        state.dbReadyPromise = new DexiePromise(function(resolve) {
          state.dbReadyResolve = resolve;
        });
        state.openCanceller = new DexiePromise(function(_, reject) {
          state.cancelOpen = reject;
        });
      }
    };
    Dexie2.prototype.close = function(_a4) {
      var _b = _a4 === void 0 ? { disableAutoOpen: true } : _a4, disableAutoOpen = _b.disableAutoOpen;
      var state = this._state;
      if (disableAutoOpen) {
        if (state.isBeingOpened) {
          state.cancelOpen(new exceptions.DatabaseClosed());
        }
        this._close();
        state.autoOpen = false;
        state.dbOpenError = new exceptions.DatabaseClosed();
      } else {
        this._close();
        state.autoOpen = this._options.autoOpen || state.isBeingOpened;
        state.openComplete = false;
        state.dbOpenError = null;
      }
    };
    Dexie2.prototype.delete = function(closeOptions) {
      var _this = this;
      if (closeOptions === void 0) {
        closeOptions = { disableAutoOpen: true };
      }
      var hasInvalidArguments = arguments.length > 0 && typeof arguments[0] !== "object";
      var state = this._state;
      return new DexiePromise(function(resolve, reject) {
        var doDelete = function() {
          _this.close(closeOptions);
          var req = _this._deps.indexedDB.deleteDatabase(_this.name);
          req.onsuccess = wrap(function() {
            _onDatabaseDeleted(_this._deps, _this.name);
            resolve();
          });
          req.onerror = eventRejectHandler(reject);
          req.onblocked = _this._fireOnBlocked;
        };
        if (hasInvalidArguments)
          throw new exceptions.InvalidArgument("Invalid closeOptions argument to db.delete()");
        if (state.isBeingOpened) {
          state.dbReadyPromise.then(doDelete);
        } else {
          doDelete();
        }
      });
    };
    Dexie2.prototype.backendDB = function() {
      return this.idbdb;
    };
    Dexie2.prototype.isOpen = function() {
      return this.idbdb !== null;
    };
    Dexie2.prototype.hasBeenClosed = function() {
      var dbOpenError = this._state.dbOpenError;
      return dbOpenError && dbOpenError.name === "DatabaseClosedError";
    };
    Dexie2.prototype.hasFailed = function() {
      return this._state.dbOpenError !== null;
    };
    Dexie2.prototype.dynamicallyOpened = function() {
      return this._state.autoSchema;
    };
    Object.defineProperty(Dexie2.prototype, "tables", {
      get: function() {
        var _this = this;
        return keys(this._allTables).map(function(name) {
          return _this._allTables[name];
        });
      },
      enumerable: false,
      configurable: true
    });
    Dexie2.prototype.transaction = function() {
      var args = extractTransactionArgs.apply(this, arguments);
      return this._transaction.apply(this, args);
    };
    Dexie2.prototype._transaction = function(mode, tables, scopeFunc) {
      var _this = this;
      var parentTransaction = PSD.trans;
      if (!parentTransaction || parentTransaction.db !== this || mode.indexOf("!") !== -1)
        parentTransaction = null;
      var onlyIfCompatible = mode.indexOf("?") !== -1;
      mode = mode.replace("!", "").replace("?", "");
      var idbMode, storeNames;
      try {
        storeNames = tables.map(function(table) {
          var storeName = table instanceof _this.Table ? table.name : table;
          if (typeof storeName !== "string")
            throw new TypeError("Invalid table argument to Dexie.transaction(). Only Table or String are allowed");
          return storeName;
        });
        if (mode == "r" || mode === READONLY)
          idbMode = READONLY;
        else if (mode == "rw" || mode == READWRITE)
          idbMode = READWRITE;
        else
          throw new exceptions.InvalidArgument("Invalid transaction mode: " + mode);
        if (parentTransaction) {
          if (parentTransaction.mode === READONLY && idbMode === READWRITE) {
            if (onlyIfCompatible) {
              parentTransaction = null;
            } else
              throw new exceptions.SubTransaction("Cannot enter a sub-transaction with READWRITE mode when parent transaction is READONLY");
          }
          if (parentTransaction) {
            storeNames.forEach(function(storeName) {
              if (parentTransaction && parentTransaction.storeNames.indexOf(storeName) === -1) {
                if (onlyIfCompatible) {
                  parentTransaction = null;
                } else
                  throw new exceptions.SubTransaction("Table " + storeName + " not included in parent transaction.");
              }
            });
          }
          if (onlyIfCompatible && parentTransaction && !parentTransaction.active) {
            parentTransaction = null;
          }
        }
      } catch (e) {
        return parentTransaction ? parentTransaction._promise(null, function(_, reject) {
          reject(e);
        }) : rejection(e);
      }
      var enterTransaction = enterTransactionScope.bind(null, this, idbMode, storeNames, parentTransaction, scopeFunc);
      return parentTransaction ? parentTransaction._promise(idbMode, enterTransaction, "lock") : PSD.trans ? usePSD(PSD.transless, function() {
        return _this._whenReady(enterTransaction);
      }) : this._whenReady(enterTransaction);
    };
    Dexie2.prototype.table = function(tableName) {
      if (!hasOwn(this._allTables, tableName)) {
        throw new exceptions.InvalidTable("Table ".concat(tableName, " does not exist"));
      }
      return this._allTables[tableName];
    };
    return Dexie2;
  })();
  var symbolObservable = typeof Symbol !== "undefined" && "observable" in Symbol ? Symbol.observable : "@@observable";
  var Observable = (function() {
    function Observable2(subscribe) {
      this._subscribe = subscribe;
    }
    Observable2.prototype.subscribe = function(x, error2, complete) {
      return this._subscribe(!x || typeof x === "function" ? { next: x, error: error2, complete } : x);
    };
    Observable2.prototype[symbolObservable] = function() {
      return this;
    };
    return Observable2;
  })();
  var domDeps;
  try {
    domDeps = {
      indexedDB: _global.indexedDB || _global.mozIndexedDB || _global.webkitIndexedDB || _global.msIndexedDB,
      IDBKeyRange: _global.IDBKeyRange || _global.webkitIDBKeyRange
    };
  } catch (e) {
    domDeps = { indexedDB: null, IDBKeyRange: null };
  }
  function liveQuery(querier) {
    var hasValue = false;
    var currentValue;
    var observable = new Observable(function(observer) {
      var scopeFuncIsAsync = isAsyncFunction(querier);
      function execute(ctx) {
        var wasRootExec = beginMicroTickScope();
        try {
          if (scopeFuncIsAsync) {
            incrementExpectedAwaits();
          }
          var rv = newScope(querier, ctx);
          if (scopeFuncIsAsync) {
            rv = rv.finally(decrementExpectedAwaits);
          }
          return rv;
        } finally {
          wasRootExec && endMicroTickScope();
        }
      }
      var closed = false;
      var abortController;
      var accumMuts = {};
      var currentObs = {};
      var subscription = {
        get closed() {
          return closed;
        },
        unsubscribe: function() {
          if (closed)
            return;
          closed = true;
          if (abortController)
            abortController.abort();
          if (startedListening)
            globalEvents.storagemutated.unsubscribe(mutationListener);
        }
      };
      observer.start && observer.start(subscription);
      var startedListening = false;
      var doQuery = function() {
        return execInGlobalContext(_doQuery);
      };
      function shouldNotify() {
        return obsSetsOverlap(currentObs, accumMuts);
      }
      var mutationListener = function(parts) {
        extendObservabilitySet(accumMuts, parts);
        if (shouldNotify()) {
          doQuery();
        }
      };
      var _doQuery = function() {
        if (closed || !domDeps.indexedDB) {
          return;
        }
        accumMuts = {};
        var subscr = {};
        if (abortController)
          abortController.abort();
        abortController = new AbortController();
        var ctx = {
          subscr,
          signal: abortController.signal,
          requery: doQuery,
          querier,
          trans: null
        };
        var ret = execute(ctx);
        if (!startedListening) {
          globalEvents.storagemutated.subscribe(mutationListener);
          startedListening = true;
        }
        Promise.resolve(ret).then(function(result) {
          hasValue = true;
          currentValue = result;
          if (closed || ctx.signal.aborted) {
            return;
          }
          if (shouldNotify()) {
            doQuery();
          } else {
            currentObs = subscr;
            if (shouldNotify()) {
              doQuery();
            } else {
              accumMuts = {};
              execInGlobalContext(function() {
                return !closed && observer.next && observer.next(result);
              });
            }
          }
        }, function(err) {
          if (closed || ctx.signal.aborted) {
            return;
          }
          hasValue = false;
          if (!["DatabaseClosedError", "AbortError"].includes(err === null || err === void 0 ? void 0 : err.name)) {
            if (!closed)
              execInGlobalContext(function() {
                if (closed)
                  return;
                observer.error && observer.error(err);
              });
          }
        });
      };
      setTimeout(doQuery, 0);
      return subscription;
    });
    observable.hasValue = function() {
      return hasValue;
    };
    observable.getValue = function() {
      return currentValue;
    };
    return observable;
  }
  var Dexie = Dexie$1;
  props(Dexie, __assign(__assign({}, fullNameExceptions), {
    delete: function(databaseName) {
      var db = new Dexie(databaseName, { addons: [] });
      return db.delete();
    },
    exists: function(name) {
      return new Dexie(name, { addons: [] }).open().then(function(db) {
        db.close();
        return true;
      }).catch("NoSuchDatabaseError", function() {
        return false;
      });
    },
    getDatabaseNames: function(cb) {
      try {
        return getDatabaseNames(Dexie.dependencies).then(cb);
      } catch (_a4) {
        return rejection(new exceptions.MissingAPI());
      }
    },
    defineClass: function() {
      function Class2(content) {
        extend2(this, content);
      }
      return Class2;
    },
    ignoreTransaction: function(scopeFunc) {
      return PSD.trans ? usePSD(PSD.transless || globalPSD, scopeFunc) : scopeFunc();
    },
    vip,
    async: function(generatorFn) {
      return function() {
        try {
          var rv = awaitIterator(generatorFn.apply(this, arguments));
          if (!rv || typeof rv.then !== "function")
            return DexiePromise.resolve(rv);
          return rv;
        } catch (e) {
          return rejection(e);
        }
      };
    },
    spawn: function(generatorFn, args, thiz) {
      try {
        var rv = awaitIterator(generatorFn.apply(thiz, args || []));
        if (!rv || typeof rv.then !== "function")
          return DexiePromise.resolve(rv);
        return rv;
      } catch (e) {
        return rejection(e);
      }
    },
    currentTransaction: {
      get: function() {
        return PSD.trans || null;
      }
    },
    waitFor: function(promiseOrFunction, optionalTimeout) {
      var promise = DexiePromise.resolve(typeof promiseOrFunction === "function" ? Dexie.ignoreTransaction(promiseOrFunction) : promiseOrFunction).timeout(optionalTimeout || 6e4);
      return PSD.trans ? PSD.trans.waitFor(promise) : promise;
    },
    Promise: DexiePromise,
    debug: {
      get: function() {
        return debug;
      },
      set: function(value) {
        setDebug(value);
      }
    },
    derive,
    extend: extend2,
    props,
    override,
    Events,
    on: globalEvents,
    liveQuery,
    extendObservabilitySet,
    getByKeyPath,
    setByKeyPath,
    delByKeyPath,
    shallowClone: shallowClone2,
    deepClone,
    getObjectDiff,
    cmp,
    asap: asap$1,
    minKey,
    addons: [],
    connections: {
      get: connections.toArray
    },
    errnames,
    dependencies: domDeps,
    cache,
    semVer: DEXIE_VERSION,
    version: DEXIE_VERSION.split(".").map(function(n) {
      return parseInt(n);
    }).reduce(function(p, c, i2) {
      return p + c / Math.pow(10, i2 * 2);
    })
  }));
  Dexie.maxKey = getMaxKey(Dexie.dependencies.IDBKeyRange);
  if (typeof dispatchEvent !== "undefined" && typeof addEventListener !== "undefined") {
    globalEvents(DEXIE_STORAGE_MUTATED_EVENT_NAME, function(updatedParts) {
      if (!propagatingLocally) {
        var event_1;
        event_1 = new CustomEvent(STORAGE_MUTATED_DOM_EVENT_NAME, {
          detail: updatedParts
        });
        propagatingLocally = true;
        dispatchEvent(event_1);
        propagatingLocally = false;
      }
    });
    addEventListener(STORAGE_MUTATED_DOM_EVENT_NAME, function(_a4) {
      var detail2 = _a4.detail;
      if (!propagatingLocally) {
        propagateLocally(detail2);
      }
    });
  }
  function propagateLocally(updateParts) {
    var wasMe = propagatingLocally;
    try {
      propagatingLocally = true;
      globalEvents.storagemutated.fire(updateParts);
      signalSubscribersNow(updateParts, true);
    } finally {
      propagatingLocally = wasMe;
    }
  }
  var propagatingLocally = false;
  var bc;
  var createBC = function() {
  };
  if (typeof BroadcastChannel !== "undefined") {
    createBC = function() {
      bc = new BroadcastChannel(STORAGE_MUTATED_DOM_EVENT_NAME);
      bc.onmessage = function(ev) {
        return ev.data && propagateLocally(ev.data);
      };
    };
    createBC();
    if (typeof bc.unref === "function") {
      bc.unref();
    }
    globalEvents(DEXIE_STORAGE_MUTATED_EVENT_NAME, function(changedParts) {
      if (!propagatingLocally) {
        bc.postMessage(changedParts);
      }
    });
  }
  if (typeof addEventListener !== "undefined") {
    addEventListener("pagehide", function(event2) {
      if (!Dexie$1.disableBfCache && event2.persisted) {
        if (debug)
          console.debug("Dexie: handling persisted pagehide");
        bc === null || bc === void 0 ? void 0 : bc.close();
        for (var _i = 0, _a4 = connections.toArray(); _i < _a4.length; _i++) {
          var db = _a4[_i];
          db.close({ disableAutoOpen: false });
        }
      }
    });
    addEventListener("pageshow", function(event2) {
      if (!Dexie$1.disableBfCache && event2.persisted) {
        if (debug)
          console.debug("Dexie: handling persisted pageshow");
        createBC();
        propagateLocally({ all: new RangeSet(-Infinity, [[]]) });
      }
    });
  }
  DexiePromise.rejectionMapper = mapError;
  setDebug(debug);

  // node_modules/preact/hooks/src/index.js
  var ObjectIs = Object.is;
  var currentIndex;
  var currentComponent;
  var currentHook = 0;
  var afterPaintEffects = [];
  var unmountCleanups = [];
  var options2 = (
    /** @type {import('./internal').Options} */
    options_default
  );
  var oldBeforeRender = options2._render;
  var oldAfterDiff = options2.diffed;
  var oldCommit = options2._commit;
  var oldBeforeUnmount = options2.unmount;
  var RAF_TIMEOUT = 35;
  var prevRaf;
  options2._flushEffects = flushUnmountCleanups;
  options2._render = (vnode) => {
    if (oldBeforeRender) oldBeforeRender(vnode);
    const component = vnode._component;
    const hooks = component.__hooks;
    if (hooks) {
      if (currentComponent == component) {
        component._renderCallbacks = [];
      } else {
        hooks._pendingEffects.some(invokeCleanup);
        hooks._pendingEffects.some(invokeEffect);
      }
      hooks._pendingEffects = [];
      hooks._list.some((hookItem) => {
        if (hookItem._nextValue) {
          hookItem._value = hookItem._nextValue;
        }
        hookItem._pendingArgs = hookItem._nextValue = void 0;
      });
    }
    currentComponent = component;
    currentIndex = 0;
  };
  options2.diffed = (vnode) => {
    if (oldAfterDiff) oldAfterDiff(vnode);
    const c = vnode._component;
    if (c && c.__hooks) {
      if (c.__hooks._pendingEffects.length) afterPaint(afterPaintEffects.push(c));
      c.__hooks._list.some((hookItem) => {
        if (hookItem._pendingArgs) hookItem._args = hookItem._pendingArgs;
      });
    }
    currentComponent = null;
  };
  options2._commit = (vnode, commitQueue) => {
    commitQueue.some((component) => {
      try {
        component._renderCallbacks.some(invokeCleanup);
        component._renderCallbacks = component._renderCallbacks.filter(
          (cb) => cb._value ? invokeEffect(cb) : true
        );
      } catch (e) {
        component._renderCallbacks = [
          () => {
            throw e;
          }
        ];
      }
    });
    if (oldCommit) oldCommit(vnode, commitQueue);
  };
  options2.unmount = (vnode) => {
    if (oldBeforeUnmount) oldBeforeUnmount(vnode);
    const c = vnode._component;
    if (c && c.__hooks) {
      let hasErrored, errorParent;
      c.__hooks._list.some((s) => {
        try {
          if (s._passive && s._cleanup) {
            if (errorParent === void 0) {
              errorParent = vnode._parent;
              while (errorParent && !(errorParent._component && errorParent._component._parentDom)) {
                errorParent = errorParent._parent;
              }
              errorParent = errorParent && errorParent._component;
            }
            s._passive = errorParent;
            afterPaint(unmountCleanups.push(s));
          } else {
            invokeCleanup(s);
          }
        } catch (e) {
          hasErrored = e;
        }
      });
      c.__hooks = void 0;
      if (hasErrored) options2._catchError(hasErrored, c._vnode);
    }
  };
  function getHookState(type2) {
    const index = currentIndex++;
    if (options2._hook) {
      options2._hook(currentComponent, index, currentHook || type2);
    }
    currentHook = 0;
    const hooks = currentComponent.__hooks || (currentComponent.__hooks = {
      _list: [],
      _pendingEffects: []
    });
    return hooks._list[index] || (hooks._list[index] = {});
  }
  function useState(initialState) {
    currentHook = 1;
    return useReducer(invokeOrReturn, initialState);
  }
  function useReducer(reducer, initialState, init) {
    const hookState = getHookState(2);
    hookState._reducer = reducer;
    if (!hookState._component) {
      hookState._value = [
        !init ? invokeOrReturn(void 0, initialState) : init(initialState),
        (action) => {
          const currentValue = (hookState._nextValue || hookState._value)[0];
          const nextValue = hookState._reducer(currentValue, action);
          if (!ObjectIs(currentValue, nextValue)) {
            hookState._nextValue = [nextValue, hookState._value[1]];
            hookState._component.setState({});
          }
        }
      ];
      hookState._component = currentComponent;
      if (!currentComponent._hasScuFromHooks) {
        currentComponent._hasScuFromHooks = true;
        const prevScu = currentComponent.shouldComponentUpdate;
        currentComponent.shouldComponentUpdate = createHookScu(prevScu);
      }
    }
    return hookState._value;
  }
  function createHookScu(prevScu) {
    return function(p, s, c) {
      const hooks = this.__hooks;
      if (!hooks) return true;
      let updatedHook = false;
      let shouldUpdate = this.props != p;
      hooks._list.some((hookItem) => {
        if (hookItem._nextValue) {
          updatedHook = true;
          if (!ObjectIs(hookItem._value[0], hookItem._nextValue[0])) {
            shouldUpdate = true;
          }
        }
      });
      if (prevScu) {
        const result = prevScu.call(this, p, s, c);
        return updatedHook ? result || shouldUpdate : result;
      }
      return !updatedHook || shouldUpdate;
    };
  }
  function useEffect(callback, args) {
    const state = getHookState(3);
    if (!options2._skipEffects && argsChanged(state._args, args)) {
      state._passive = true;
      state._value = callback;
      state._pendingArgs = args;
      currentComponent.__hooks._pendingEffects.push(state);
    }
  }
  function useLayoutEffect(callback, args) {
    const state = getHookState(4);
    if (!options2._skipEffects && argsChanged(state._args, args)) {
      state._passive = false;
      state._value = callback;
      state._pendingArgs = args;
      currentComponent._renderCallbacks.push(state);
    }
  }
  function useRef(initialValue) {
    currentHook = 5;
    return useMemo(() => ({ current: initialValue }), []);
  }
  function useMemo(factory, args) {
    const state = getHookState(7);
    if (argsChanged(state._args, args)) {
      state._value = factory();
      state._args = args;
    }
    return state._value;
  }
  function useContext(context) {
    const provider = currentComponent.context[context._id];
    const state = getHookState(9);
    state._context = context;
    if (!provider) return context._defaultValue;
    if (state._value == null) {
      state._value = true;
      provider.sub(currentComponent);
    }
    return provider.props.value;
  }
  function flushUnmountCleanups(isPaint) {
    let state, deferred = [];
    while (state = unmountCleanups.shift()) {
      try {
        invokeCleanup(state);
      } catch (e) {
        if (isPaint) {
          state = /** @type {any} */
          state._passive;
          options2._catchError(e, { _parent: state && state._vnode });
        } else {
          state._cleanup = () => {
            throw e;
          };
          deferred.push(state);
        }
      }
    }
    unmountCleanups = deferred;
  }
  function flushAfterPaintEffects() {
    let component;
    do {
      flushUnmountCleanups(1);
      while (component = afterPaintEffects.shift()) {
        const hooks = component.__hooks;
        if (!component._parentDom || !hooks) continue;
        try {
          hooks._pendingEffects.some(invokeCleanup);
          hooks._pendingEffects.some(invokeEffect);
          hooks._pendingEffects = [];
        } catch (e) {
          hooks._pendingEffects = [];
          options2._catchError(e, component._vnode);
        }
      }
    } while (unmountCleanups.length);
  }
  var HAS_RAF = typeof requestAnimationFrame == "function";
  function afterNextFrame(callback) {
    const done = () => {
      clearTimeout(timeout);
      if (HAS_RAF) cancelAnimationFrame(raf);
      setTimeout(callback);
    };
    const timeout = setTimeout(done, RAF_TIMEOUT);
    var raf = HAS_RAF && requestAnimationFrame(done);
  }
  function afterPaint(newQueueLength) {
    if (newQueueLength == 1 || prevRaf != options2.requestAnimationFrame) {
      prevRaf = options2.requestAnimationFrame;
      (prevRaf || afterNextFrame)(flushAfterPaintEffects);
    }
  }
  function invokeCleanup(hook) {
    let cleanup = hook._cleanup;
    if (typeof cleanup == "function") {
      hook._cleanup = void 0;
      cleanup();
    }
  }
  function invokeEffect(hook) {
    hook._cleanup = hook._value();
  }
  function argsChanged(oldArgs, newArgs) {
    return !oldArgs || oldArgs.length != newArgs.length || newArgs.some((arg, index) => !ObjectIs(arg, oldArgs[index]));
  }
  function invokeOrReturn(arg, f) {
    return typeof f == "function" ? f(arg) : f;
  }

  // src/domain/model.ts
  var defaults = {
    lang: "en",
    theme: "auto",
    autoAdd: true,
    notify: false,
    interval: 0,
    hide: false
  };
  function blank(info) {
    return {
      ...info,
      id: crypto.randomUUID(),
      addedAt: Date.now(),
      archived: false,
      journal: [],
      seen: 0,
      detail: {},
      status: {},
      documents: {}
    };
  }
  function unread(entry) {
    return entry.journal.reduce((n, b) => n + (b.number > entry.seen ? b.changes.length : 0), 0);
  }
  function filed(entry) {
    const d = entry.detail.last?.value;
    return d?.submissionDate ?? d?.submissionTimestamp ?? entry.status.last?.value.submittedDate;
  }
  function form(entry) {
    return entry.detail.last?.value.formType || entry.status.last?.value.formType;
  }
  function safeForm(entry) {
    const code = form(entry) ?? "";
    return /^[A-Z]{1,2}-\d{2,4}[A-Z]{0,2}$/.test(code) ? code : void 0;
  }

  // src/domain/dates.ts
  var dayMs = 864e5;
  function parseDate(value) {
    if (!value) return;
    const raw = value.trim().replace(/^(\d{2})-(\d{2})-(\d{4})/, "$3-$1-$2").replace(" ", "T");
    const match = /^(\d{4})-(\d{2})-(\d{2})(T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)?$/.exec(raw);
    if (!match) return;
    const day = raw.slice(0, 10);
    const local = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (!Number.isFinite(local.getTime()) || localDay(local) !== day) return;
    const timed = !!match[4] && !/^T00:00(?::00(?:\.0+)?)?(?:Z|[+-]00:?00)?$/.test(match[4]);
    const date2 = timed ? new Date(raw.replace(/([+-]\d\d)(\d\d)$/, "$1:$2")) : local;
    if (!Number.isFinite(date2.getTime()) || raw.includes("T24:")) return;
    return { date: date2, timed, day: localDay(date2), zoned: /(?:Z|[+-]\d\d:?\d\d)$/.test(raw) };
  }
  function localDay(now = /* @__PURE__ */ new Date()) {
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0")
    ].join("-");
  }
  function daysSince(value, now = /* @__PURE__ */ new Date()) {
    const parsed = parseDate(value);
    if (!parsed) return;
    return (Date.parse(localDay(now)) - Date.parse(parsed.day)) / dayMs;
  }
  function relativeDays(value, lang, now = /* @__PURE__ */ new Date()) {
    const days = daysSince(value, now);
    if (days == null || days < 0) return;
    if (days === 0) return lang === "es" ? "hoy" : "today";
    if (days === 1) return lang === "es" ? "hace 1 día" : "1 day ago";
    return lang === "es" ? `hace ${days} días` : `${days} days ago`;
  }
  function when(value, lang, withTime = false) {
    const parsed = parseDate(value);
    if (!parsed) return "—";
    return parsed.date.toLocaleString(lang, {
      dateStyle: "medium",
      timeStyle: withTime && parsed.timed ? "short" : void 0
    });
  }
  function stamp(ms, lang) {
    return new Date(ms).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" });
  }
  function upcoming(value, now) {
    const d = parseDate(value);
    return d && (d.timed ? d.date >= now : d.day >= localDay(now));
  }
  function calendar(value, now, uid) {
    const parsed = parseDate(value);
    if (!parsed) return;
    const compact = (d) => d.toISOString().replaceAll(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const time3 = parsed.zoned ? compact(parsed.date) : compact(new Date(parsed.date.getTime() - parsed.date.getTimezoneOffset() * 6e4)).slice(
      0,
      -1
    );
    const start2 = parsed.timed ? `DTSTART:${time3}` : `DTSTART;VALUE=DATE:${parsed.day.replaceAll("-", "")}`;
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//CaseLedger//Reminder//EN",
      "BEGIN:VEVENT",
      `UID:${uid}@caseledger.local`,
      `DTSTAMP:${compact(now)}`,
      start2,
      "SUMMARY:Appointment",
      "DESCRIPTION:Verify the time and location on your official notice.",
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:Appointment reminder",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      ""
    ].join("\r\n");
  }

  // src/domain/observations.ts
  function eventKey(event2) {
    return event2.eventId ? JSON.stringify(["id", event2.eventId]) : JSON.stringify([
      "event",
      event2.eventCode,
      event2.eventTimestamp || event2.eventDateTime,
      event2.createdAtTimestamp || event2.createdAt
    ]);
  }
  function matchRows(before, after, identity) {
    const remaining = new Map(before.entries());
    const matches = Array(after.length).fill(void 0);
    function pair(key) {
      const groups = /* @__PURE__ */ new Map();
      for (const [i2, row] of remaining) {
        const id2 = key(row);
        const group = groups.get(id2) ?? [];
        group.push(i2);
        groups.set(id2, group);
      }
      for (const [i2, row] of after.entries()) {
        if (matches[i2] !== void 0) continue;
        const j = groups.get(key(row))?.shift();
        if (j === void 0) continue;
        matches[i2] = j;
        remaining.delete(j);
      }
    }
    pair((row) => JSON.stringify(row, Object.keys(row).sort()));
    pair(identity);
    return { matches, remaining };
  }
  function observeEvents(previous, events, at) {
    if (!events) return previous;
    const { matches, remaining } = matchRows(
      previous.map((x) => x.event),
      events,
      eventKey
    );
    const current = events.map((event2, i2) => {
      const j = matches[i2];
      return { event: event2, firstSeenAt: j === void 0 ? at : previous[j]?.firstSeenAt ?? at };
    });
    return [...current, ...previous.filter((_, i2) => remaining.has(i2))];
  }
  function eventObservations(entry) {
    const last = entry.detail.last;
    const saved = entry.observedEvents ?? [];
    return last ? observeEvents(saved, last.value.events, last.at) : saved;
  }
  function currentStatus(s) {
    if (!(s.statusTitle || s.statusTitleSpanish || s.statusText || s.statusTextSpanish || s.currentActionCode || s.currentActionCodeDate))
      return;
    return {
      date: s.currentActionCodeDate,
      actionCode: s.currentActionCode,
      statusTitle: s.statusTitle,
      statusTitleSpanish: s.statusTitleSpanish,
      statusText: s.statusText,
      statusTextSpanish: s.statusTextSpanish
    };
  }
  function records(status2) {
    const current = currentStatus(status2);
    const history2 = status2.historicalCaseStatuses ?? [];
    return current ? [current, ...history2] : history2;
  }
  function earlierStatuses(previous, status2) {
    const last = previous.status.last;
    if (!last) return;
    const before = [...records(last.value), ...previous.earlierStatuses ?? []];
    const { remaining } = matchRows(
      before,
      records(status2),
      (s) => JSON.stringify([
        s.date,
        s.actionCode,
        s.statusTitle || s.statusTitleSpanish || s.description || s.text,
        s.jurisdiction,
        s.jurisdictionDescription
      ])
    );
    if (remaining.size) return [...remaining.values()];
  }
  function officeLabel(office) {
    const name = office?.jurisdictionDescription;
    const code = office?.jurisdiction;
    return name && code && name !== code ? `${name} (${code})` : name || code || void 0;
  }
  function reportedOffice(row) {
    if (row) {
      const status2 = row.status.last?.value;
      if (officeLabel(status2)) return { office: status2, saved: !!row.status.error || row.archived };
      if (officeLabel(row.omittedStatus)) return { office: row.omittedStatus, saved: true };
    }
    return { office: void 0, saved: false };
  }
  function initialOffice(entry) {
    if (entry.initialOffice) return entry.initialOffice;
    if (entry.journal.some((b) => b.changes.some((c) => c.kind === "office"))) return;
    const last = entry.status.last;
    const value = officeLabel(last?.value);
    if (value && last) return { value, at: last.at };
  }
  function noticesOf(entry) {
    const last = entry.detail.last;
    return last?.value.notices ? { value: last.value.notices, at: last.at } : entry.savedNotices;
  }
  function matchingNotice(request2, notices) {
    const id2 = request2.noticeId;
    if (!id2) return;
    const matches = notices.filter((n) => (n.noticeId || n.letterId) === id2);
    return matches.length === 1 ? matches[0] : void 0;
  }

  // src/domain/summary.ts
  function evidenceState(r) {
    const recorded = r.isRespondedTo === true || (r.responseCount ?? 0) > 0 || !!r.latestResponseDate;
    if (recorded && (r.isRespondedTo === false || r.responseCount === 0)) return "conflict";
    if (recorded) return "recorded";
    if (r.finalized) return "finalized";
    if (r.isExpired) return "expired";
    if (r.isRespondedTo === false) return "open";
    return "unknown";
  }
  function actions(entry, now) {
    const d = entry.detail.last?.value;
    const result = [];
    const stale = !!entry.detail.error;
    if (d?.actionRequired) result.push({ kind: "action", stale });
    for (const r of d?.evidenceRequests ?? []) {
      const state = evidenceState(r);
      if (state !== "recorded" && state !== "finalized")
        result.push({ kind: "evidence", date: r.expirationDate, stale });
    }
    for (const n of noticesOf(entry)?.value ?? []) {
      if (upcoming(n.appointmentDateTime, now))
        result.push({ kind: "appointment", date: n.appointmentDateTime, stale: stale || !d?.notices });
    }
    if (entry.inquiry && entry.inquiry <= localDay(now) && !d?.closed)
      result.push({ kind: "inquiry", date: entry.inquiry });
    return result;
  }
  function language(lang) {
    return (english, spanish) => lang === "es" ? spanish : english;
  }

  // src/services/refresh.ts
  var Refresh = class {
    jobs = /* @__PURE__ */ new Map();
    tail = Promise.resolve();
    pauseUntil = 0;
    raw = /* @__PURE__ */ new Map();
    hooks;
    db;
    constructor(db, hooks) {
      this.db = db;
      this.hooks = hooks;
    }
    pending(id2) {
      return this.jobs.has(id2);
    }
    get working() {
      return this.jobs.size > 0;
    }
    cancel(id2) {
      this.jobs.get(id2)?.abort();
      this.jobs.delete(id2);
      this.raw.delete(id2);
      this.hooks.update();
    }
    stop() {
      for (const job of this.jobs.values()) job.abort();
      this.jobs.clear();
      this.raw.clear();
      this.hooks.update();
    }
    run(id2) {
      if (this.jobs.has(id2)) return this.tail;
      if (Date.now() < this.pauseUntil) {
        this.hooks.busy();
        return this.tail;
      }
      const job = new AbortController();
      const { signal } = job;
      this.jobs.set(id2, job);
      this.hooks.update();
      this.tail = this.tail.then(async () => {
        try {
          if (signal.aborted || Date.now() < this.pauseUntil) return;
          const current = await this.db.begin(id2);
          if (!current || signal.aborted) return;
          const { readings, raw, busy } = await readCase(current.receipt, signal);
          if (busy) {
            this.pauseUntil = Date.now() + 6e4;
            this.hooks.busy();
          }
          const changed = await this.db.commit(id2, current.ticket, readings, signal);
          if (changed === void 0 || signal.aborted) return;
          this.raw.set(id2, raw);
          if (changed) this.hooks.changed();
        } catch (error2) {
          if (!signal.aborted) {
            if (error2 instanceof SignedOut) this.hooks.signOut();
            else this.hooks.error();
          }
        } finally {
          if (this.jobs.get(id2) === job) {
            this.jobs.delete(id2);
            this.hooks.update();
          }
        }
      });
      return this.tail;
    }
  };

  // src/domain/documents.ts
  function fingerprint(d) {
    return JSON.stringify([d.contentId, d.fileName, d.type, d.sourceType, d.createDate]);
  }
  function documentChanges(before, after) {
    const prior = new Set(before.keys());
    const next = new Set(after.keys());
    const changes = [];
    function record(previous, current) {
      changes.push({
        kind: current ? "document" : "documentMissing",
        before: previous?.fileName || previous?.type || void 0,
        after: current?.fileName || current?.type || void 0,
        document: { previous, current }
      });
    }
    function pair(key, exact = false) {
      function grouped(rows, indexes) {
        const groups = /* @__PURE__ */ new Map();
        for (const index of indexes) {
          const row = rows[index];
          const id2 = row && key(row);
          if (!id2) continue;
          const group = groups.get(id2) ?? [];
          group.push(index);
          groups.set(id2, group);
        }
        return groups;
      }
      const old = grouped(before, prior);
      for (const [id2, indices] of grouped(after, next)) {
        const matches = old.get(id2);
        if (!matches || !exact && (indices.length !== 1 || matches.length !== 1)) continue;
        for (const index of indices) {
          const previous = matches.pop();
          if (previous === void 0) break;
          prior.delete(previous);
          next.delete(index);
          if (!exact) record(before[previous], after[index]);
        }
      }
    }
    pair(fingerprint, true);
    pair((row) => row.contentId || void 0);
    pair((row) => row.fileName ? JSON.stringify([row.fileName, row.sourceType]) : void 0);
    for (const i2 of next) record(void 0, after[i2]);
    for (const i2 of prior) record(before[i2], void 0);
    return changes;
  }

  // src/domain/fields.ts
  var fieldNames = {
    statusTitle: ["Status", "Estado"],
    statusTitleSpanish: ["Spanish status", "Estado en español"],
    statusText: ["Status text", "Texto del estado"],
    statusTextSpanish: ["Spanish text", "Texto en español"],
    currentActionCode: ["Current code", "Código actual"],
    currentActionCodeDate: ["Status date", "Fecha del estado"],
    jurisdiction: ["Office code", "Código de oficina"],
    jurisdictionDescription: ["Office name", "Nombre de oficina"],
    date: ["Date", "Fecha"],
    actionCode: ["Action code", "Código de acción"],
    description: ["Description", "Descripción"],
    text: ["Text", "Texto"],
    formName: ["Form name", "Nombre de formulario"],
    formType: ["Form", "Formulario"],
    elisChannelType: ["Filing channel", "Canal de presentación"],
    submissionTimestamp: ["Filing timestamp", "Fecha y hora de presentación"],
    submissionDate: ["Filing date", "Fecha de presentación"],
    submittedDate: ["Filing date", "Fecha de presentación"],
    modifiedDate: ["Status modified", "Estado modificado"],
    updatedAt: ["Update date", "Fecha de actualización"],
    updatedAtTimestamp: ["Update timestamp", "Fecha y hora de actualización"],
    closed: ["Closed", "Cerrado"],
    actionRequired: ["Action required", "Requiere acción"],
    isPremiumProcessed: ["Premium processing", "Procesamiento prioritario"],
    isPremiumRefunded: ["Premium refund", "Reembolso prioritario"],
    ackedByAdjudicatorAndCms: ["Adjudicator and CMS acknowledgment", "Acuse del adjudicador y CMS"],
    cmsFailure: ["CMS failure flag", "Indicador de error de CMS"],
    nonElisPaperFiled: ["Non-ELIS paper filing", "Presentación en papel fuera de ELIS"],
    noticeMailingPrefIndicator: ["Notice mailing preference", "Preferencia de envío de avisos"],
    docMailingPrefIndicator: ["Document mailing preference", "Preferencia de envío de documentos"],
    areAllGroupStatusesComplete: [
      "Group status completion flag",
      "Indicador de estados de grupo completos"
    ],
    areAllGroupMembersAuthorizedForTravel: ["Group travel flag", "Indicador de viaje del grupo"],
    eventId: ["Event ID", "ID del evento"],
    eventCode: ["Event code", "Código de evento"],
    eventDescription: ["Event description", "Descripción del evento"],
    eventTimestamp: ["Event timestamp", "Fecha y hora del evento"],
    eventDateTime: ["Event date", "Fecha del evento"],
    createdAt: ["Recorded date", "Fecha de registro"],
    createdAtTimestamp: ["Recorded timestamp", "Fecha y hora de registro"],
    letterId: ["Letter ID", "ID de carta"],
    noticeId: ["Notice ID", "ID de aviso"],
    requestId: ["Request ID", "ID de solicitud"],
    noticeText: ["Notice text", "Texto del aviso"],
    noticeTextSpanish: ["Spanish notice", "Aviso en español"],
    actionType: ["Type", "Tipo"],
    generationDate: ["Issued", "Emitido"],
    appointmentDateTime: ["Appointment", "Cita"],
    trackingNumber: ["Tracking number", "Número de seguimiento"],
    carrier: ["Carrier", "Transportista"],
    expirationDate: ["Reported deadline", "Plazo indicado"],
    responseCount: ["Responses", "Respuestas"],
    latestResponseDate: ["Latest response", "Última respuesta"],
    isRespondedTo: ["Response recorded", "Respuesta registrada"],
    isExpired: ["Marked expired", "Marcada como vencida"],
    finalized: ["Finalized", "Finalizada"],
    fileName: ["File name", "Nombre del archivo"],
    contentId: ["Content ID", "ID del contenido"],
    type: ["Document type", "Tipo de documento"],
    sourceType: ["Source", "Origen"],
    createDate: ["Created", "Creado"]
  };
  function label(key, lang) {
    return fieldNames[key][lang === "es" ? 1 : 0];
  }
  function present(value) {
    return value !== void 0 && value !== null && value !== "";
  }
  function fieldsOf(before, after, keys2) {
    const names = keys2 ?? Object.keys({ ...before, ...after }).filter((k) => Object.hasOwn(fieldNames, k));
    const fields = [];
    for (const key of names) {
      const a = before?.[key];
      const b = after?.[key];
      if (a === b || !present(a) && !present(b)) continue;
      fields.push({
        key,
        before: present(a) ? String(a) : void 0,
        after: present(b) ? String(b) : void 0
      });
    }
    return fields;
  }

  // src/domain/changes.ts
  function merge2(previous, result, at) {
    return result.ok ? { last: { at, value: result.value }, attemptedAt: at } : { last: previous.last, error: result.error, attemptedAt: at };
  }
  function known(latest, omitted2) {
    return { ...latest, ...omitted2 };
  }
  function omitted(current, previous) {
    if (!previous) return;
    const missing = {};
    for (const key of Object.keys(previous))
      if (!present(current[key]) && present(previous[key])) missing[key] = previous[key];
    if (Object.keys(missing).length) return missing;
  }
  function compareOffices(a, b) {
    let comparable = false;
    for (const key of ["jurisdiction", "jurisdictionDescription"]) {
      if (!a[key] || !b[key]) continue;
      if (a[key] !== b[key]) return "changed";
      comparable = true;
    }
    return comparable ? "same" : "unknown";
  }
  function compareList(changes, before, after, key, compare, missing, active = before.length) {
    if (!after) return;
    const { matches, remaining } = matchRows(before, after, key);
    for (const [i2, row] of after.entries()) {
      const j = matches[i2];
      const old = j === void 0 ? void 0 : before[j];
      const restored = j !== void 0 && j >= active;
      const fields = fieldsOf(old, row);
      if (old && !fields.length && !restored) continue;
      changes.push({ ...compare(old, row, restored), fields });
    }
    for (const [i2, old] of remaining) {
      if (i2 >= active) continue;
      changes.push({ ...missing(old), fields: fieldsOf(old) });
    }
  }
  function compareFields(changes, source, a, b) {
    return (kind, ...keys2) => {
      const fields = fieldsOf(a, b, keys2).filter((field) => field.after !== void 0);
      const first = fields[0];
      if (!first) return;
      const wording2 = first.key === "statusText" || first.key === "statusTextSpanish";
      changes.push({
        kind: wording2 ? "wording" : kind,
        source,
        before: first.before,
        after: first.after,
        fields
      });
    };
  }
  function statusChanges(a, b, changes) {
    const group = compareFields(changes, "status", a, b);
    group(
      "status",
      "statusTitle",
      "statusTitleSpanish",
      "currentActionCode",
      "currentActionCodeDate",
      "statusText",
      "statusTextSpanish"
    );
    if (compareOffices(a, b) === "changed") {
      changes.push({ kind: "office", before: officeLabel(a), after: officeLabel(b) });
    }
    group("form", "formType");
    group("refund", "isPremiumRefunded");
    group("premium", "isPremiumProcessed");
    group("updated", "modifiedDate");
    group("submitted", "submittedDate");
    const title = (row) => row.statusTitle || row.statusTitleSpanish || row.statusText || row.actionCode || row.date || void 0;
    compareList(
      changes,
      a.historicalCaseStatuses ?? [],
      b.historicalCaseStatuses,
      (row) => JSON.stringify([row.actionCode, row.date]),
      (old, row) => ({ kind: "history", before: old && title(old), after: title(row) }),
      (old) => ({ kind: "historyMissing", before: title(old) })
    );
  }
  function detailChanges(previous, a, b, changes) {
    const group = compareFields(changes, "detail", a, b);
    group("closed", "closed");
    group("action", "actionRequired");
    group("submitted", "submissionDate", "submissionTimestamp");
    group("form", "formType", "formName");
    group("channel", "elisChannelType");
    group("premium", "isPremiumProcessed");
    group(
      "indicator",
      "ackedByAdjudicatorAndCms",
      "cmsFailure",
      "nonElisPaperFiled",
      "noticeMailingPrefIndicator",
      "docMailingPrefIndicator",
      "areAllGroupStatusesComplete",
      "areAllGroupMembersAuthorizedForTravel"
    );
    compareList(
      changes,
      a.evidenceRequests ?? [],
      b.evidenceRequests,
      (row) => row.noticeId || row.requestId || JSON.stringify([row.generationDate, row.actionType]),
      (old, row) => ({
        kind: "request",
        before: old && JSON.stringify(old),
        after: JSON.stringify(row)
      }),
      (old) => ({ kind: "requestMissing", before: JSON.stringify(old) })
    );
    compareList(
      changes,
      noticesOf(previous)?.value ?? [],
      b.notices,
      (row) => row.letterId || row.noticeId || JSON.stringify([row.generationDate, row.actionType]),
      (old, row) => {
        if (row.appointmentDateTime && row.appointmentDateTime !== old?.appointmentDateTime)
          return {
            kind: "appointment",
            before: old?.appointmentDateTime ?? void 0,
            after: row.appointmentDateTime
          };
        if (old?.appointmentDateTime && !row.appointmentDateTime)
          return { kind: "appointmentMissing", before: old.appointmentDateTime };
        return {
          kind: "notice",
          before: old?.actionType ?? void 0,
          after: row.actionType || row.generationDate || void 0
        };
      },
      (old) => ({
        kind: "noticeMissing",
        before: [old.actionType, old.appointmentDateTime || old.generationDate].filter(Boolean).join(" · ")
      })
    );
    const observed = eventObservations(previous);
    compareList(
      changes,
      observed.map((x) => x.event),
      b.events,
      eventKey,
      (old, row, restored) => ({
        kind: restored ? "eventRestored" : old ? "eventUpdated" : "event",
        before: old?.eventCode ?? void 0,
        after: row.eventCode ?? void 0,
        recordId: row.eventId ?? void 0
      }),
      (old) => ({
        kind: "eventMissing",
        before: old.eventCode ?? void 0,
        recordId: old.eventId ?? void 0
      }),
      a.events?.length ?? observed.length
    );
    group("updated", "updatedAtTimestamp", "updatedAt");
  }
  function diff2(previous, readings) {
    const changes = [];
    const { status: s, detail: d, documents: docs } = readings;
    const status2 = previous.status.last?.value;
    const detail2 = previous.detail.last?.value;
    if (s.ok && status2) statusChanges(known(status2, previous.omittedStatus), s.value, changes);
    if (docs.ok && previous.documents.last)
      changes.push(...documentChanges(previous.documents.last.value, docs.value));
    if (d.ok && detail2)
      detailChanges(previous, known(detail2, previous.omittedDetail), d.value, changes);
    return changes;
  }
  function reconcile(previous, readings, at) {
    const changes = diff2(previous, readings);
    const number3 = (previous.journal[0]?.number ?? 0) + 1;
    const { detail: detail2, status: status2 } = readings;
    const oldStatus = previous.status.last?.value;
    const oldDetail = previous.detail.last?.value;
    const priorStatus = oldStatus && known(oldStatus, previous.omittedStatus);
    const omittedStatus = status2.ok ? omitted(status2.value, priorStatus) : previous.omittedStatus;
    if (omittedStatus && status2.ok && priorStatus && officeLabel(status2.value) && compareOffices(priorStatus, status2.value) !== "same") {
      delete omittedStatus.jurisdiction;
      delete omittedStatus.jurisdictionDescription;
    }
    const omittedDetail = detail2.ok ? omitted(detail2.value, oldDetail && known(oldDetail, previous.omittedDetail)) : previous.omittedDetail;
    if (omittedDetail && detail2.ok) delete omittedDetail.notices;
    const next = {
      ...previous,
      omittedDetail,
      omittedStatus,
      initialOffice: initialOffice(previous),
      earlierStatuses: status2.ok ? earlierStatuses(previous, status2.value) : previous.earlierStatuses,
      observedEvents: observeEvents(
        eventObservations(previous),
        detail2.ok ? detail2.value.events : void 0,
        at
      ),
      savedNotices: detail2.ok && detail2.value.notices == null ? noticesOf(previous) : detail2.ok ? void 0 : previous.savedNotices,
      detail: merge2(previous.detail, detail2, at),
      status: merge2(previous.status, status2, at),
      documents: merge2(previous.documents, readings.documents, at),
      journal: changes.length ? [{ at, number: number3, changes }, ...previous.journal] : previous.journal
    };
    next.initialOffice ??= initialOffice(next);
    return next;
  }

  // src/services/storage.ts
  function matchKey(receipt) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(receipt));
  }
  var Store = class extends Dexie$1 {
    cases;
    settings;
    dismissed;
    constructor(name = "CaseLedger") {
      super(name);
      this.version(1).stores({ cases: "id,&receipt,addedAt", settings: "" });
      this.version(2).stores({ dismissed: "" });
    }
    async snapshot() {
      const [rows, prefs] = await Promise.all([
        this.cases.orderBy("addedAt").toArray(),
        this.settings.get("prefs")
      ]);
      return { rows, prefs: { ...defaults, ...prefs } };
    }
    async addDiscovered(receipts, signal) {
      const numbers = [...new Set(receipts.map((n) => receiptSchema.parse(n)))];
      if (!numbers.length || signal.aborted) return [];
      const keys2 = await Promise.all(numbers.map(matchKey));
      if (signal.aborted) return [];
      return this.transaction("rw", this.cases, this.settings, this.dismissed, async () => {
        if ((await this.settings.get("prefs"))?.autoAdd === false) return [];
        const saved = new Set(await this.cases.where("receipt").anyOf(numbers).uniqueKeys());
        const skipped = await this.dismissed.bulkGet(keys2);
        const added = numbers.filter((n, i2) => !saved.has(n) && !skipped[i2]).map((receipt) => blank({ receipt, nickname: "", group: "", inquiry: "" }));
        if (signal.aborted || !added.length) return [];
        await this.cases.bulkAdd(added);
        return added.map((row) => row.id);
      });
    }
    async forget(row) {
      const key = await Dexie$1.waitFor(matchKey(row.receipt));
      await this.cases.delete(row.id);
      await this.dismissed.put(true, key);
    }
    remove(id2) {
      return this.transaction("rw", this.cases, this.dismissed, async () => {
        const row = await this.cases.get(id2);
        if (row) await this.forget(row);
      });
    }
    async edit(info, id2) {
      receiptSchema.parse(info.receipt);
      const key = await matchKey(info.receipt);
      return this.transaction("rw", this.cases, this.dismissed, async () => {
        const old = id2 ? await this.cases.get(id2) : void 0;
        if (id2 && !old) throw new Error("Removed");
        if (old && old.receipt !== info.receipt) await this.forget(old);
        const row = old && old.receipt === info.receipt ? { ...old, ...info } : blank(info);
        await this.cases.put(row);
        await this.dismissed.delete(key);
        return row;
      });
    }
    seen(id2, number3) {
      return this.cases.where("id").equals(id2).modify((row) => {
        row.seen = Math.max(row.seen, number3);
      });
    }
    seenAll(entries) {
      if (!entries.length) return Promise.resolve();
      return this.transaction("rw", this.cases, async () => {
        for (const { id: id2, number: number3 } of entries) {
          await this.cases.where("id").equals(id2).modify((row) => {
            row.seen = Math.max(row.seen, number3);
          });
        }
      });
    }
    archive(id2, archived) {
      return this.cases.update(id2, { archived, ticket: void 0 });
    }
    async begin(id2) {
      const ticket = crypto.randomUUID();
      return this.transaction("rw", this.cases, async () => {
        const row = await this.cases.get(id2);
        if (!row || row.archived) return;
        await this.cases.update(id2, { ticket });
        return { receipt: row.receipt, ticket };
      });
    }
    // Read the latest metadata inside the same transaction as the write. Another
    // tab may have deleted, archived, re-added, or refreshed the receipt meanwhile.
    commit(id2, ticket, readings, signal) {
      return this.transaction("rw", this.cases, async (transaction) => {
        const old = await this.cases.get(id2);
        if (signal.aborted || !old || old.ticket !== ticket || old.archived) return;
        const next = reconcile(old, readings, Date.now());
        await this.cases.put({ ...next, ticket: void 0 });
        if (signal.aborted) transaction.abort();
        return next.journal.length > old.journal.length;
      });
    }
    erase() {
      return this.transaction("rw", this.cases, this.settings, this.dismissed, async () => {
        await this.cases.clear();
        await this.dismissed.clear();
        await this.settings.clear();
        await this.settings.put({ ...defaults, autoAdd: false }, "prefs");
      });
    }
  };

  // src/ui/office.ts
  function officeInfo(row, lang) {
    const t = language(lang);
    const { office, saved } = reportedOffice(row);
    const name = office?.jurisdictionDescription;
    const code = office?.jurisdiction;
    const label3 = officeLabel(office);
    const prefix = saved ? t("Last known office", "Última oficina conocida") : t("Reported office", "Oficina indicada");
    return {
      state: !label3 ? "unknown" : saved ? "saved" : "reported",
      title: label3 ? [prefix, label3].join(" · ") : t("Office not reported", "Oficina sin indicar"),
      badge: [saved && t("Last known", "Última"), code || name || t("Office —", "Oficina —")].filter(Boolean).join(" "),
      name: name && code && name !== code ? name : void 0
    };
  }

  // src/ui/theme.css
  var theme_default = `/* Both the panel and receipt badges live in their own shadow roots. */
[data-theme] {
  color-scheme: light;
  --paper: #fff;
  --card: #fff;
  --sidebar: #fafafa;
  --ink: #18181b;
  --muted: #66666f;
  --line: #e4e4e7;
  --soft: #f4f4f5;
  --selected: #fff;
  --active: #eaeaed;
  --primary: #18181b;
  --on-primary: #fafafa;
  --warn: #92400e;
  --warm: #fff7e6;
  --danger: #b91c1c;
  --success: #07825e;
  --blue: #3f529b;
  --cool: #eef2ff;
  --ring: #a1a1aa;
  --radius: 8px;
  --radius-lg: 12px;
  --shadow-xs: 0 1px 2px rgb(0 0 0 / 5%);
  --shadow-sm: 0 1px 3px rgb(0 0 0 / 6%), 0 1px 2px -1px rgb(0 0 0 / 5%);
}
[data-theme="dark"] {
  color-scheme: dark;
  --paper: #09090b;
  --card: #18181b;
  --sidebar: #101012;
  --ink: #fafafa;
  --muted: #a1a1aa;
  --line: #303034;
  --soft: #27272a;
  --selected: #3f3f46;
  --active: #27272a;
  --primary: #f4f4f5;
  --on-primary: #18181b;
  --warn: #fcd58b;
  --warm: #35291b;
  --danger: #fca5a5;
  --success: #34d399;
  --blue: #b6c3ff;
  --cool: #25283d;
  --ring: #71717a;
}
.office-badge {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
  gap: 4px;
  max-width: 100%;
  border-radius: 6px;
  padding: 3px 7px;
  font:
    600 11px / 1.4 ui-sans-serif,
    system-ui,
    sans-serif;
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
  color: var(--ink);
  background: var(--soft);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 8%, transparent);
  user-select: none;
}
.office-badge[data-state="saved"] {
  color: var(--warn);
  background: var(--warm);
}
.office-badge[data-state="unknown"] {
  color: var(--muted);
  background: transparent;
  box-shadow: inset 0 0 0 1px var(--line);
}
`;

  // src/ui/accountBadges.ts
  function anchors(root) {
    const result = /* @__PURE__ */ new Map();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node2 = walker.nextNode(); node2; node2 = walker.nextNode()) {
      if (!(node2 instanceof Text)) continue;
      const text2 = node2.nodeValue ?? "";
      const match = /\b([a-z]{3}[-\s]?[\d*](?:-?\d){9})\s*$/i.exec(text2);
      if (!match?.[1]) continue;
      const number3 = receiptNumber(match[1]);
      const parent = node2.parentElement;
      if (!number3 || !(parent instanceof HTMLElement) || parent.closest("script,style,noscript,textarea,select,pre,code,[hidden],[contenteditable]"))
        continue;
      const standalone = /^[#:\s]*$/.test(text2.slice(0, match.index));
      if (!standalone && !discover(text2, []).includes(number3)) continue;
      if (!parent.getClientRects().length || getComputedStyle(parent).visibility !== "visible")
        continue;
      result.set(parent.closest("a,button,[role=button]") ?? node2, number3);
    }
    return result;
  }
  function createBadge() {
    const host = document.createElement("span");
    host.setAttribute("data-caseledger-office", "");
    host.setAttribute("role", "img");
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = theme_default + `
    :host {all:initial;display:inline-block;vertical-align:middle;margin-inline-start:7px;max-width:100%;user-select:none}
    .office-badge {box-sizing:border-box;padding:2px 6px}
    @media print { :host { display:none } }`;
    const text2 = document.createElement("span");
    text2.className = "office-badge";
    shadow.append(style, text2);
    return { host, text: text2 };
  }
  var AccountBadges = class {
    targets = /* @__PURE__ */ new Map();
    badges = /* @__PURE__ */ new Map();
    offices = /* @__PURE__ */ new Map();
    theme = "light";
    scan = (root) => {
      this.targets = anchors(root);
      this.sync();
    };
    update(rows, lang, theme) {
      this.theme = theme;
      this.offices = new Map(rows.map((row) => [row.receipt, officeInfo(row, lang)]));
      this.sync();
    }
    clear() {
      this.targets.clear();
      this.offices.clear();
      this.sync();
    }
    sync() {
      for (const [anchor2, number3] of this.targets) {
        const info = this.offices.get(number3);
        if (!anchor2.isConnected || !info) continue;
        const badge = this.badges.get(anchor2) ?? createBadge();
        if (badge.text.dataset.theme !== this.theme) badge.text.dataset.theme = this.theme;
        const title = `CaseLedger · ${info.title}`;
        if (badge.host.title !== title) {
          badge.host.title = title;
          badge.host.setAttribute("aria-label", title);
          badge.text.dataset.state = info.state;
          badge.text.textContent = info.badge;
        }
        if (anchor2.nextSibling !== badge.host) anchor2.after(badge.host);
        this.badges.set(anchor2, badge);
      }
      for (const [anchor2, badge] of this.badges) {
        const number3 = this.targets.get(anchor2);
        const info = number3 && this.offices.get(number3);
        if (!anchor2.isConnected || !info) {
          badge.host.remove();
          this.badges.delete(anchor2);
        }
      }
    }
  };

  // src/domain/delivery.ts
  var label2 = /\b(?:tracking\s*(?:number|no\.?|#)|n[uú]mero de (?:rastreo|seguimiento))\s*(?:assigned\s*)?(?:(?:is|es)\s*)?[:#]?\s*([a-z]{2}\d{9}us|\d[\d -]{16,58}\d)\b/gi;
  var usps = /^(?:9\d{19}(?:\d{2})?|420(?:\d{23}|\d{27}|\d{31})|[A-Z]{2}\d{9}US)$/;
  var otherCarrier = /\b(?:fedex|ups|dhl)\b/i;
  function deliveryNumbers(texts, number3, carrier) {
    const found = /* @__PURE__ */ new Set();
    if (carrier && !/^(?:usps|u\.?s\.? postal service|united states postal service)$/i.test(carrier))
      return [];
    function add(raw) {
      const id2 = raw.replace(/[ -]/g, "").toUpperCase();
      if (usps.test(id2)) found.add(id2);
    }
    if (number3 && /^[a-z\d -]{13,60}$/i.test(number3)) add(number3);
    for (const text2 of texts) {
      if (!text2 || otherCarrier.test(text2)) continue;
      for (const match of text2.matchAll(label2)) if (match[1]) add(match[1]);
    }
    return [...found].map((id2) => ({
      id: id2,
      url: `https://tools.usps.com/go/TrackConfirmAction?tLabels=${id2}`
    }));
  }

  // src/services/files.ts
  function download(name, data, mime) {
    const url = URL.createObjectURL(new Blob([data], { type: mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3e4);
  }
  async function copyText(text2, host = document.body) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text2);
        return true;
      }
    } catch {
    }
    const area = document.createElement("textarea");
    area.value = text2;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;inset:-9999px;opacity:0";
    host.append(area);
    try {
      area.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }

  // node_modules/preact/jsx-runtime/src/index.js
  var vnodeId2 = 0;
  function createVNode2(type2, props2, key, isStaticChildren, __source, __self) {
    if (!props2) props2 = {};
    let normalizedProps = props2, ref, i2;
    if ("ref" in normalizedProps && typeof type2 != "function") {
      normalizedProps = {};
      for (i2 in props2) {
        if (i2 == "ref") {
          ref = props2[i2];
        } else {
          normalizedProps[i2] = props2[i2];
        }
      }
    }
    const vnode = {
      type: type2,
      props: normalizedProps,
      key,
      ref,
      _children: null,
      _parent: null,
      _depth: 0,
      _dom: null,
      _component: null,
      constructor: VNODE_MARKER,
      _original: --vnodeId2,
      _index: -1,
      _flags: 0
    };
    if (__source || __self) {
      vnode.__source = __source;
      vnode.__self = __self;
    }
    if (options_default.vnode) options_default.vnode(vnode);
    return vnode;
  }

  // src/ui/common.tsx
  var PreferencesContext = createContext(defaults);
  function usePrefs() {
    const prefs = useContext(PreferencesContext);
    return { ...prefs, t: language(prefs.lang) };
  }
  function Label({ row, index }) {
    const { hide: hide2, t } = usePrefs();
    return /* @__PURE__ */ createVNode2(Fragment, { children: hide2 ? [safeForm(row), `${t("Case", "Caso")} ${index}`].filter(Boolean).join(" · ") : row.nickname || form(row) || `${t("Case", "Caso")} ${index}` });
  }
  var icons = {
    office: "M3 21h18M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M9 7h1m4 0h1M9 11h1m4 0h1M10 21v-6h4v6",
    external: "M14 4h6v6M20 4L10 14M10 5H5v14h14v-5",
    calendar: "M4 5h16v16H4z M4 10h16 M8 3v4M16 3v4M8 14h2m4 0h2M8 17h2",
    action: "M12 3 2 20h20ZM12 9v4m0 3v.1",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
    shield: "M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8.5 12l2.5 2.5L16 9",
    trash: "M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7",
    edit: "M4 16 16 4a2 2 0 0 1 4 4L8 20l-5 1zM14 6l4 4",
    archive: "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
    grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    folder: "M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v11H3zM3 10h18",
    layers: "m12 3 10 5-10 5L2 8z M2 12l10 5 10-5M2 16l10 5 10-5",
    logo: "M5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M8 3v18 M11 8h6 M11 12h6 M11 16h4",
    refresh: "M20 10a8 8 0 0 0-14-4L3 9 M3 4v5h5 M4 14a8 8 0 0 0 14 4l3-3 M21 20v-5h-5",
    close: "M6 6l12 12M6 18 18 6",
    add: "M5 12h14M12 5v14",
    settings: "M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11 M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    back: "M20 12H4 m7-7-7 7 7 7",
    report: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6M9 16h4",
    inbox: "M3 13l3-9h12l3 9v7H3z M3 13h5l2 3h4l2-3h5",
    chevron: "M9 5l7 7-7 7",
    chevronDown: "M6 9l6 6 6-6",
    menu: "M3 6h18M3 12h18M3 18h18",
    check: "M4 12l5 5 11-11",
    github: "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4 M9 18c-4.51 2-5-2-7-2",
    eye: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    eyeOff: "M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49 M14.084 14.158a3 3 0 0 1-4.242-4.242 M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143 M2 2l20 20",
    copy: "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
    share: "M12 3v12 M8 7l4-4 4 4 M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"
  };
  function Icon({ name }) {
    return /* @__PURE__ */ createVNode2(
      "svg",
      {
        width: "18",
        height: "18",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.8",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
        children: /* @__PURE__ */ createVNode2("path", { d: icons[name] })
      }
    );
  }
  function CopyButton({
    value,
    label: label3,
    copiedLabel,
    text: text2,
    class: className = "subtle copy-btn"
  }) {
    const [copied, setCopied] = useState(false);
    const timer = useRef(void 0);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    async function copy(host) {
      if (!await copyText(value, host)) return;
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    }
    return /* @__PURE__ */ createVNode2(
      "button",
      {
        type: "button",
        class: className,
        "data-copied": copied || void 0,
        "aria-label": copied ? copiedLabel : label3,
        title: copied ? copiedLabel : label3,
        onClick: (e) => void copy(e.currentTarget.closest("dialog") ?? document.body),
        children: [
          /* @__PURE__ */ createVNode2(Icon, { name: copied ? "check" : "copy" }),
          text2 && /* @__PURE__ */ createVNode2("span", { children: copied ? copiedLabel : text2 })
        ]
      }
    );
  }

  // src/ui/CaseDetails.tsx
  var reasons = {
    unavailable: ["Unavailable for this receipt", "No disponible para este recibo"],
    restricted: ["Access denied for this account", "Sin acceso en esta cuenta"],
    network: ["Connection or service error", "Error de conexión o servicio"],
    busy: [
      "Rate limited · wait before retrying",
      "Demasiadas consultas · espere antes de reintentar"
    ],
    format: ["Unexpected response", "Respuesta inesperada"],
    empty: ["No information returned", "No se recibió información"]
  };
  function Freshness({ row }) {
    const { t, lang } = usePrefs();
    const at = row.detail.last?.at;
    if (at && sources.every((k) => !row[k].error && row[k].last?.at === at))
      return /* @__PURE__ */ createVNode2("details", { class: "fresh", children: [
        /* @__PURE__ */ createVNode2("summary", { children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "check" }),
          t("Checked", "Revisado"),
          " ",
          stamp(at, lang)
        ] }),
        /* @__PURE__ */ createVNode2(Sources, { row })
      ] });
    return /* @__PURE__ */ createVNode2(Sources, { row });
  }
  function Sources({ row }) {
    const { lang, t } = usePrefs();
    return /* @__PURE__ */ createVNode2("div", { class: "sources", children: sources.map((key, i2) => {
      const s = row[key];
      return /* @__PURE__ */ createVNode2("div", { class: s.error ? "fail" : "", children: [
        /* @__PURE__ */ createVNode2("strong", { children: [t("Details", "Detalles"), t("Status", "Estado"), t("Documents", "Documentos")][i2] }),
        s.error && /* @__PURE__ */ createVNode2("span", { children: t(...reasons[s.error]) }),
        /* @__PURE__ */ createVNode2("span", { children: s.last ? (s.error ? t("Saved", "Guardado") : t("Checked", "Revisado")) + " " + stamp(s.last.at, lang) : t("No saved data", "Sin datos guardados") })
      ] }, key);
    }) });
  }
  function Delivery({ texts, notice: notice2 }) {
    const { hide: hide2, t } = usePrefs();
    if (hide2) return null;
    const links = deliveryNumbers(texts, notice2?.trackingNumber, notice2?.carrier);
    if (!links.length) return null;
    return /* @__PURE__ */ createVNode2("div", { class: "delivery", children: [
      links.map(({ id: id2, url }) => /* @__PURE__ */ createVNode2("div", { class: "line spread", children: [
        /* @__PURE__ */ createVNode2("code", { children: id2 }),
        /* @__PURE__ */ createVNode2("a", { href: url, target: "_blank", rel: "noopener noreferrer", referrerPolicy: "no-referrer", children: [
          t("Track with USPS", "Rastrear con USPS"),
          " ",
          /* @__PURE__ */ createVNode2(Icon, { name: "external" })
        ] })
      ] }, id2)),
      /* @__PURE__ */ createVNode2("small", { children: t(
        "Opening the link shares the tracking number with USPS.",
        "Al abrir el enlace se comparte el número de rastreo con USPS."
      ) })
    ] });
  }
  function Request({ r, viewNotice }) {
    const { lang, t, hide: hide2 } = usePrefs();
    const states = {
      open: t("No response reported", "Sin respuesta registrada"),
      recorded: t("Response recorded", "Respuesta registrada"),
      conflict: t(
        "Conflicting response data · verify with USCIS",
        "Datos contradictorios · verifique con USCIS"
      ),
      expired: t("Marked expired", "Marcada como vencida"),
      finalized: t("Marked finalized", "Marcada como finalizada"),
      unknown: t("Response unknown", "Respuesta desconocida")
    };
    return /* @__PURE__ */ createVNode2("article", { class: "slab request-card", children: [
      /* @__PURE__ */ createVNode2("span", { class: "glyph", children: /* @__PURE__ */ createVNode2(Icon, { name: "report" }) }),
      /* @__PURE__ */ createVNode2("h4", { children: !hide2 && r.actionType ? r.actionType : t("Request for evidence", "Solicitud de evidencia") }),
      /* @__PURE__ */ createVNode2("strong", { children: states[evidenceState(r)] }),
      /* @__PURE__ */ createVNode2("p", { children: [
        t("Issued", "Emitida"),
        " ",
        when(r.generationDate, lang),
        " ·",
        " ",
        t("Reported deadline", "Fecha límite indicada"),
        " ",
        when(r.expirationDate, lang)
      ] }),
      r.responseCount != null && /* @__PURE__ */ createVNode2("p", { children: [
        t("Responses recorded", "Respuestas registradas"),
        " · ",
        r.responseCount
      ] }),
      r.latestResponseDate && /* @__PURE__ */ createVNode2("p", { children: [
        t("Latest response", "Última respuesta"),
        " · ",
        when(r.latestResponseDate, lang, true)
      ] }),
      r.finalized && /* @__PURE__ */ createVNode2("small", { children: [
        t("Finalized", "Finalizada"),
        " "
      ] }),
      viewNotice && /* @__PURE__ */ createVNode2("button", { type: "button", class: "text-link", onClick: viewNotice, children: [
        /* @__PURE__ */ createVNode2(Icon, { name: "report" }),
        t("View matching notice", "Ver aviso correspondiente")
      ] }),
      r.isExpired && /* @__PURE__ */ createVNode2("small", { children: t("Expired", "Vencida") })
    ] });
  }
  function NoticeCard({
    notice: n,
    register
  }) {
    const { lang, t, hide: hide2 } = usePrefs();
    const date2 = parseDate(n.appointmentDateTime);
    function save() {
      const data = calendar(n.appointmentDateTime, /* @__PURE__ */ new Date(), crypto.randomUUID());
      if (data) download("appointment.ics", data, "text/calendar");
    }
    return /* @__PURE__ */ createVNode2("article", { ref: register, tabIndex: -1, class: "slab notice-card", children: [
      /* @__PURE__ */ createVNode2("span", { class: "glyph", children: /* @__PURE__ */ createVNode2(Icon, { name: date2 ? "calendar" : "report" }) }),
      /* @__PURE__ */ createVNode2("h4", { children: !hide2 && n.actionType ? n.actionType : t("Notice", "Aviso") }),
      /* @__PURE__ */ createVNode2("p", { children: [
        t("Issued", "Emitido"),
        " ",
        when(n.generationDate, lang)
      ] }),
      !hide2 && (n.noticeText || n.noticeTextSpanish) && /* @__PURE__ */ createVNode2("p", { children: lang === "es" && n.noticeTextSpanish || n.noticeText || n.noticeTextSpanish }),
      /* @__PURE__ */ createVNode2(Delivery, { texts: [n.noticeText, n.noticeTextSpanish, n.actionType], notice: n }),
      date2 && /* @__PURE__ */ createVNode2(Fragment, { children: [
        /* @__PURE__ */ createVNode2("strong", { children: [
          t("Appointment", "Cita"),
          " · ",
          when(n.appointmentDateTime, lang, true)
        ] }),
        /* @__PURE__ */ createVNode2("p", { children: !date2.timed ? t("Time not supplied", "Hora no indicada") : date2.zoned ? t("Shown in your local time zone", "En su zona horaria local") : t("Time zone not supplied", "Zona horaria no indicada") }),
        /* @__PURE__ */ createVNode2("button", { type: "button", onClick: save, children: t("Save calendar reminder", "Guardar recordatorio") })
      ] })
    ] });
  }
  function Details({ row, now }) {
    const { lang, t, hide: hide2 } = usePrefs();
    const d = row.detail.last?.value;
    const s = row.status.last?.value;
    const status2 = (lang === "es" ? s?.statusTitleSpanish : void 0) || s?.statusTitle || s?.statusTitleSpanish;
    const body = (lang === "es" ? s?.statusTextSpanish : void 0) || s?.statusText || s?.statusTextSpanish;
    const noticeRefs = useRef(/* @__PURE__ */ new Map());
    const snapshot = noticesOf(row);
    const notices = snapshot?.value ?? [];
    function goToNotice(notice2) {
      const el = noticeRefs.current.get(notice2);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "center" });
    }
    const filedAt = filed(row);
    const filedAge = relativeDays(filedAt, lang, now);
    const updatedAt = d?.updatedAtTimestamp ?? d?.updatedAt ?? s?.modifiedDate;
    const updatedAge = relativeDays(updatedAt, lang, now);
    const yes = (v) => v == null ? t("Unknown", "Desconocido") : v ? t("Yes", "Sí") : t("No", "No");
    const { office, saved } = reportedOffice(row);
    const facts = [
      [t("Filed", "Presentado"), [when(filedAt, lang), filedAge].filter(Boolean).join(" · ")],
      [
        saved ? t("Last known office", "Última oficina conocida") : t("Reported jurisdiction", "Jurisdicción indicada"),
        !hide2 && officeLabel(office) || "—"
      ],
      [t("Action required", "Requiere acción"), yes(d?.actionRequired)],
      [t("Closed", "Cerrado"), yes(d?.closed)],
      [
        t("Record updated", "Registro actualizado"),
        [when(updatedAt, lang, true), updatedAge].filter(Boolean).join(" · ")
      ],
      [t("Filing channel", "Canal de presentación"), !hide2 && d?.elisChannelType || "—"],
      [
        t("Premium processing", "Procesamiento prioritario"),
        yes(d?.isPremiumProcessed ?? s?.isPremiumProcessed)
      ],
      [t("Premium refund", "Reembolso prioritario"), yes(s?.isPremiumRefunded)]
    ];
    return /* @__PURE__ */ createVNode2(Fragment, { children: [
      s && !hide2 && /* @__PURE__ */ createVNode2("section", { class: "status", children: [
        /* @__PURE__ */ createVNode2("span", { class: "kicker", children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "layers" }),
          t("USCIS status", "Estado de USCIS"),
          " ",
          s.currentActionCodeDate && ` · ${when(s.currentActionCodeDate, lang)}`
        ] }),
        /* @__PURE__ */ createVNode2("h3", { children: status2 }),
        body && /* @__PURE__ */ createVNode2("p", { children: body }),
        lang === "en" && s.statusTextSpanish && /* @__PURE__ */ createVNode2("details", { children: [
          /* @__PURE__ */ createVNode2("summary", { children: "Español" }),
          /* @__PURE__ */ createVNode2("p", { lang: "es", children: [
            s.statusTitleSpanish,
            " · ",
            s.statusTextSpanish
          ] })
        ] }),
        lang === "es" && s.statusText && /* @__PURE__ */ createVNode2("details", { children: [
          /* @__PURE__ */ createVNode2("summary", { children: "English" }),
          /* @__PURE__ */ createVNode2("p", { lang: "en", children: [
            s.statusTitle,
            " · ",
            s.statusText
          ] })
        ] }),
        /* @__PURE__ */ createVNode2(Delivery, { texts: [s.statusText, s.statusTextSpanish] })
      ] }),
      hide2 && /* @__PURE__ */ createVNode2("p", { children: t(
        "Free text and identifiers are hidden.",
        "El texto libre y los identificadores están ocultos."
      ) }),
      d?.actionRequired === true && /* @__PURE__ */ createVNode2("p", { class: "callout", children: t(
        "USCIS reports action required. Check your official notices.",
        "USCIS indica que se requiere acción. Revise los avisos oficiales."
      ) }),
      !!(notices.length || d?.evidenceRequests?.length) && /* @__PURE__ */ createVNode2("section", { children: [
        /* @__PURE__ */ createVNode2("h3", { children: t("Notices & evidence", "Avisos y evidencia") }),
        /* @__PURE__ */ createVNode2("p", { children: t(
          "Verify dates, time and instructions on the official notice.",
          "Verifique las fechas, la hora y las instrucciones en el aviso oficial."
        ) }),
        snapshot && !d?.notices && /* @__PURE__ */ createVNode2("p", { class: "callout", children: [
          t("Notice list unavailable. Saved", "Avisos no disponibles. Guardados"),
          " ",
          stamp(snapshot.at, lang)
        ] }),
        /* @__PURE__ */ createVNode2("div", { class: "notice-grid", children: [
          d?.evidenceRequests?.map((r) => {
            const match = matchingNotice(r, notices);
            return /* @__PURE__ */ createVNode2(Request, { r, viewNotice: match ? () => goToNotice(match) : void 0 });
          }),
          notices.map((n) => /* @__PURE__ */ createVNode2(
            NoticeCard,
            {
              notice: n,
              register: (el) => {
                if (el) noticeRefs.current.set(n, el);
                else noticeRefs.current.delete(n);
              }
            }
          ))
        ] })
      ] }),
      /* @__PURE__ */ createVNode2("section", { children: [
        /* @__PURE__ */ createVNode2("h3", { children: t("Case facts", "Datos del caso") }),
        /* @__PURE__ */ createVNode2("dl", { class: "facts", children: facts.map(([key, value]) => /* @__PURE__ */ createVNode2("div", { children: [
          /* @__PURE__ */ createVNode2("dt", { children: key }),
          /* @__PURE__ */ createVNode2("dd", { children: value })
        ] }, key)) }),
        /* @__PURE__ */ createVNode2("p", { children: t(
          "A record update alone does not identify a decision.",
          "Una actualización por sí sola no indica una decisión."
        ) }),
        /* @__PURE__ */ createVNode2(
          "a",
          {
            href: "https://egov.uscis.gov/processing-times/",
            referrerPolicy: "no-referrer",
            target: "_blank",
            rel: "noopener noreferrer",
            children: [
              t("Check USCIS processing times", "Consultar los tiempos de USCIS"),
              " ↗"
            ]
          }
        ),
        row.inquiry && /* @__PURE__ */ createVNode2("p", { children: [
          t("Inquiry reminder", "Recordatorio de consulta"),
          " · ",
          when(row.inquiry, lang)
        ] })
      ] })
    ] });
  }

  // src/ui/Documents.tsx
  function DocumentInfo({ doc, version: version2 }) {
    const { lang, t, hide: hide2 } = usePrefs();
    return /* @__PURE__ */ createVNode2("div", { class: "doc-info", children: [
      version2 && /* @__PURE__ */ createVNode2("span", { class: "kicker", children: version2 }),
      /* @__PURE__ */ createVNode2("h4", { children: !hide2 && doc.type ? doc.type : t("Document", "Documento") }),
      /* @__PURE__ */ createVNode2("p", { children: [
        !hide2 && doc.sourceType && /* @__PURE__ */ createVNode2(Fragment, { children: [
          doc.sourceType,
          " · "
        ] }),
        when(doc.createDate, lang, true)
      ] }),
      !hide2 && doc.fileName && /* @__PURE__ */ createVNode2("code", { children: doc.fileName }),
      !hide2 && doc.contentId && /* @__PURE__ */ createVNode2("details", { children: [
        /* @__PURE__ */ createVNode2("summary", { children: t("Content ID", "ID de contenido") }),
        /* @__PURE__ */ createVNode2("code", { children: doc.contentId })
      ] })
    ] });
  }
  function Documents({ row }) {
    const { lang, t } = usePrefs();
    const docs = row.documents.last?.value;
    const revisions = row.journal.flatMap(
      (batch) => batch.changes.flatMap(
        (change) => change.document ? [{ ...change.document, at: batch.at }] : []
      )
    );
    return /* @__PURE__ */ createVNode2("section", { class: "documents", children: [
      /* @__PURE__ */ createVNode2("h3", { children: [
        t("On file", "En el registro"),
        " ",
        docs && /* @__PURE__ */ createVNode2("span", { class: "count", children: docs.length })
      ] }),
      !docs ? /* @__PURE__ */ createVNode2("p", { children: t("Document list unavailable.", "Lista de documentos no disponible.") }) : !docs.length ? /* @__PURE__ */ createVNode2("p", { children: t("USCIS returned an empty document list.", "USCIS devolvió una lista vacía.") }) : /* @__PURE__ */ createVNode2("div", { class: "doc-list", children: docs.map((doc) => /* @__PURE__ */ createVNode2("article", { class: "doc-row", children: [
        /* @__PURE__ */ createVNode2("span", { class: "glyph", children: /* @__PURE__ */ createVNode2(Icon, { name: "report" }) }),
        /* @__PURE__ */ createVNode2(DocumentInfo, { doc })
      ] })) }),
      /* @__PURE__ */ createVNode2("section", { children: [
        /* @__PURE__ */ createVNode2("h3", { children: t("Version history", "Historial de versiones") }),
        revisions.some((r) => !r.current) && /* @__PURE__ */ createVNode2("p", { children: t(
          "A missing entry alone does not confirm deletion.",
          "La ausencia de un documento no confirma su eliminación."
        ) }),
        revisions.length === 0 && /* @__PURE__ */ createVNode2("p", { children: t("No changes recorded yet.", "Aún no hay cambios registrados.") }),
        revisions.map(({ previous, current, at }) => /* @__PURE__ */ createVNode2("article", { class: "revision slab", children: [
          /* @__PURE__ */ createVNode2("div", { class: "line spread", children: [
            /* @__PURE__ */ createVNode2("strong", { children: !current ? t("No longer listed", "Ya no figura") : !previous ? t("Added", "Agregado") : previous.contentId && current.contentId && previous.contentId !== current.contentId ? t("Content ID changed", "Cambió el ID de contenido") : t("Metadata changed", "Cambiaron los datos") }),
            /* @__PURE__ */ createVNode2("small", { children: stamp(at, lang) })
          ] }),
          /* @__PURE__ */ createVNode2("div", { class: "versions", children: [
            previous && /* @__PURE__ */ createVNode2(DocumentInfo, { doc: previous, version: t("Previous", "Anterior") }),
            current && /* @__PURE__ */ createVNode2(DocumentInfo, { doc: current, version: t("At this check", "En esta consulta") })
          ] })
        ] }))
      ] })
    ] });
  }

  // src/ui/Receipt.tsx
  var OfficeContext = createContext({ rows: /* @__PURE__ */ new Map(), lang: "en", hide: true });
  function ReceiptProvider({
    rows,
    lang,
    hide: hide2 = false,
    children
  }) {
    const value = useMemo(
      () => ({
        rows: new Map(rows.map((row) => [row.receipt, row])),
        lang,
        hide: hide2
      }),
      [rows, lang, hide2]
    );
    return /* @__PURE__ */ createVNode2(OfficeContext.Provider, { value, children });
  }
  function OfficeBadge({ number: number3, full = false }) {
    const { hide: hide2, rows, lang } = useContext(OfficeContext);
    if (hide2) return null;
    const row = rows.get(receiptNumber(number3) ?? "");
    const { badge, name, state, title } = officeInfo(row, lang);
    return /* @__PURE__ */ createVNode2(Fragment, { children: [
      /* @__PURE__ */ createVNode2("span", { class: "office-badge", "data-state": state, title, role: "img", "aria-label": title, children: [
        /* @__PURE__ */ createVNode2(Icon, { name: "office" }),
        badge
      ] }),
      full && name && /* @__PURE__ */ createVNode2("span", { class: "office-name", "aria-hidden": "true", children: name })
    ] });
  }
  function Receipt({
    number: number3,
    full = false,
    copyable = false
  }) {
    const { hide: hide2, lang } = useContext(OfficeContext);
    if (hide2) return null;
    const t = language(lang);
    return /* @__PURE__ */ createVNode2("span", { class: "receipt", children: [
      /* @__PURE__ */ createVNode2("span", { class: "receipt-number", children: number3 }),
      copyable && /* @__PURE__ */ createVNode2(
        CopyButton,
        {
          value: number3,
          label: t("Copy receipt number", "Copiar número de recibo"),
          copiedLabel: t("Copied", "Copiado"),
          class: "subtle copy-inline"
        }
      ),
      /* @__PURE__ */ createVNode2(OfficeBadge, { number: number3, full })
    ] });
  }

  // src/domain/labels.ts
  var changeLabels = {
    status: ["Status changed", "Cambio de estado"],
    wording: ["Status wording changed", "Cambio de texto"],
    office: ["Reported office changed", "Cambio de oficina indicada"],
    history: ["Status history updated", "Historial actualizado"],
    historyMissing: ["Status no longer listed", "El estado ya no figura en el historial"],
    form: ["Form information changed", "Cambió la información del formulario"],
    channel: ["Filing channel changed", "Cambió el canal de presentación"],
    indicator: ["Case indicators changed", "Cambiaron los indicadores del caso"],
    updated: ["Record timestamp changed", "Fecha de actualización modificada"],
    action: ["Action required", "Requiere acción"],
    closed: ["Case closure", "Cierre del caso"],
    documentMissing: ["Document no longer listed", "El documento ya no figura en la lista"],
    noticeMissing: ["Notice no longer listed", "El aviso ya no figura en la lista"],
    appointmentMissing: ["Appointment date no longer listed", "La fecha de la cita ya no figura"],
    document: ["Document updated", "Documento actualizado"],
    appointment: ["Appointment updated", "Cita actualizada"],
    notice: ["Notice updated", "Aviso actualizado"],
    event: ["Event recorded", "Evento registrado"],
    eventUpdated: ["Event revised", "Evento modificado"],
    eventMissing: ["Event no longer listed", "El evento ya no figura en la lista"],
    eventRestored: ["Event listed again", "El evento vuelve a figurar en la lista"],
    request: ["Evidence request updated", "Solicitud de evidencia actualizada"],
    requestMissing: [
      "Evidence request no longer listed",
      "La solicitud de evidencia ya no figura en la lista"
    ],
    premium: ["Premium processing", "Procesamiento prioritario"],
    refund: ["Premium refund", "Reembolso prioritario"],
    submitted: ["Filing date", "Fecha de presentación"]
  };
  function changeFields(change) {
    return change.fields ?? fieldsOf(change.document?.previous, change.document?.current);
  }
  function fieldText(field, lang) {
    const flag2 = [
      "actionRequired",
      "closed",
      "isPremiumProcessed",
      "isPremiumRefunded",
      "isExpired",
      "isRespondedTo",
      "finalized",
      "ackedByAdjudicatorAndCms",
      "cmsFailure",
      "nonElisPaperFiled",
      "noticeMailingPrefIndicator",
      "docMailingPrefIndicator",
      "areAllGroupStatusesComplete",
      "areAllGroupMembersAuthorizedForTravel"
    ].includes(field.key);
    const value = (x) => !flag2 ? x : x === "true" ? lang === "es" ? "Sí" : "Yes" : x === "false" ? "No" : x;
    return [value(field.before), value(field.after)].filter(Boolean).join(" → ");
  }
  function describeChange(change, lang) {
    const t = language(lang);
    const dated = ["appointment", "appointmentMissing", "submitted", "updated"].includes(change.kind);
    function value(text2) {
      if (change.kind === "request" || change.kind === "requestMissing") {
        let parsed;
        try {
          parsed = JSON.parse(text2);
        } catch {
          return t("Review notice", "Revise el aviso");
        }
        const result = evidence.safeParse(parsed);
        if (!result.success) return t("Review notice", "Revise el aviso");
        const r = result.data;
        const description = {
          conflict: t("Verify conflicting response details", "Verifique la respuesta contradictoria"),
          recorded: t("Response recorded", "Respuesta registrada"),
          open: t("No response reported", "Sin respuesta registrada"),
          finalized: t("Finalized", "Finalizada"),
          expired: t("Expired", "Vencida"),
          unknown: t("Response unknown", "Respuesta desconocida")
        };
        return [
          r.actionType,
          description[evidenceState(r)],
          r.expirationDate && when(r.expirationDate, lang),
          r.responseCount != null && [t("Responses", "Respuestas"), r.responseCount].join(" ")
        ].filter(Boolean).join(" · ");
      }
      if (["action", "closed", "premium", "refund"].includes(change.kind))
        return text2 === "true" ? t("Yes", "Sí") : t("No", "No");
      if (dated) return when(text2, lang, true);
      return text2;
    }
    if (change.kind === "indicator")
      return changeFields(change).map((f) => [label(f.key, lang), fieldText(f, lang)].join(" · ")).join(" / ");
    const before = change.before && value(change.before);
    const after = change.after && value(change.after);
    if (dated && before && before === after && change.before !== change.after)
      return [change.before, change.after].join(" → ");
    return [before === after ? void 0 : before, after].filter(Boolean).join(" → ");
  }

  // src/domain/niem.ts
  var meanings = {
    AA: "Base fee adjustment made",
    AA0: "AAO attorney attached",
    AAB: "Received - fingerprint fee",
    AAC: "Base fee adjustment made",
    AALB: "Received at the lockbox",
    ABA: "Received, fee waived",
    ABB: "Received - fee collected elsewhere",
    ACA: "Received, fee in suspense",
    ACB: "Fee suspense action - determined that fee required",
    ACC: "Fee suspense removed - rejected since fee not paid",
    ADA: "Fee suspense removed - fee accepted",
    ADB: "Fee suspense removed - fee waived",
    ADC: "Fee suspense removed - no fee required",
    AE: "Case resubmitted",
    AF: "Rejected",
    AFAA: "Rejected/check/MO not signed",
    AFAB: "Rejected/application/petition not signed",
    AFAC: "Rejected/incorrect or no fee",
    AFAD: "Rejected/not current version of form",
    AFAE: "Rejected/case improperly appealed",
    AFAI: "Reject/form not signed/incorrect fee",
    AFBA: "Rejected/check/MO & application/petition not signed",
    AFBB: "Rejected/check/MO not signed and incorrect or no fee",
    AFBC: "Rejected/check/MO not signed & not current version of form",
    AFBD: "Rejected/check/MO not signed & case improperly appealed",
    AFBE: "Rejected/application/petition not signed and incorrect or no fee",
    AFBF: "Rejected/app/pet not signed & not current version of form",
    AFBG: "Rejected/application/petition not signed & case improperly appeal",
    AFBH: "Rejected/incorrect or no fee & not current version of form",
    AFBI: "Rejected/incorrect or no fee & case improperly appealed",
    AFBJ: "Rejected/not current version of form & case improperly appealed",
    AFCA: "Rejected/check/MO & app/pet not signed and incorrect or no fee",
    AFCB: "Rejected/check/MO & app/pet not signed & not current form",
    AFCC: "Rejected/check/MO & app/pet not signed & case improperly appealed",
    AFCD: "Rejected/check/MO not signed, incorrect fee, not current form",
    AFCE: "Rejected/check/MO not signed, incorrect fee, improper appeal",
    AFCF: "Rejected/check/MO not signed, not current form, improper appeal",
    AFCG: "Rejected/app/pet not signed, incorrect fee, not current form",
    AFCH: "Rejected/app/pet not signed, incorrect fee, improper appeal",
    AFCI: "Rejected/app/pet not signed, not current form, improper appeal",
    AFCJ: "Rejected/incorrect fee, not current form, improper appeal",
    AFDA: "Rejected/check/MO & app/pet not signed, incorr fee, not curr form",
    AFDB: "Rejected/check/MO & app/pet not signed, incorr fee, improp appeal",
    AFDC: "Rejected/check/MO & app/pet not signed, not curr form, improp app",
    AFDD: "Rejected/check/MO not signed, no fee, not curr form, improp app",
    AFDE: "Rejected/app/pet not signed, no fee, not curr form, improp appeal",
    AFEA: "Rejected/nothing signed, incorrect fee, not curr form, improp app",
    AFFA: "Rejected/filed too early",
    AFZZ: "Rejected/other",
    AGA: "Reopened or reconsidered on service motion without appeal",
    AGB: "Reopened/reconsidered on USCIS motion based on appeal",
    AH: "Reopened by court remand",
    AI: "Terminated case reopened",
    AJA: "Check bounced, case not yet completed",
    AJB: "Check bounced, case already approved",
    AJC: "Check bounced, case already denied, revoked, or abandoned",
    AKA: "Bounced check corrected on case not yet completed",
    AKB: "Bounced check corrected on case already approved",
    AKC: "Bounced check corrected on case already denied",
    ALA: "Bounced check not corrected, rejected",
    ALB: "Bounced check not corrected, revoked",
    ALC: "Bounced check not corrected on previous denial",
    ALD: "Bounced check correction deficient",
    AMA: "Credit card verification suspense",
    AMB: "Credit card payment approved",
    AMC: "Credit card payment rejected",
    AMD: "Credit card verification unsuccessful",
    ANA: "Fee refunded",
    ANB: "Fee refund sent",
    ANC: "Fee surcharge refunded",
    AOA: "Fpf deficiency - incorrect amount",
    AOB: "Fpf deficiency - remittance not signed",
    AOC: "Fpf deficiency - remittance not signed and incorrect amount",
    BA: "Relocated for processing",
    BAA: "Remoted for processing",
    BB: "Relocated to new jurisdiction",
    BC: "Relocated from sc to local office for standard interview",
    BD: "Relocated from sc for field review or investigation",
    BE: "Appeal/motion/certification sent to AAO",
    BF: "Appeal/motion/certification sent to EOIR",
    BG: "Relocated to originating office by AAO",
    BH: "Relocated to originating office by EOIR",
    BI: "Relocated to origination office by DOS for review",
    BJ: "Relocate to asylum office",
    BK: "Relocated to MFAS",
    BK0: "Motion to appellate body",
    BK1: "Bl1 physical case file relocated from NBC to field office",
    BL2: "Electronic file relocated from ASC to NBC",
    BL3: "Electronic file relocated from ASC to field office",
    CA: "Relocated received from other INS center or office",
    CB: "Relocated received from AAO",
    CC: "Relocated received from EOIR",
    CD: "Case relocated received from state department for review",
    "Card Destroyed": "Card Destroyed",
    "Card Resent": "Card Resent",
    "Card Undeliverable": "Card Undeliverable",
    "Card in Production": "Card in Production",
    DA: "Approved/notice ordered",
    DAEA: "Split decision/notice ordered",
    DB: "Approved & certified/notice ordered",
    DC: "Approved in part/notice ordered",
    DD: "Approved in part & certified/notice ordered",
    DE: "Case ordered approved by AAO/notice ordered",
    DF: "Case ordered approved by EOIR/notice ordered",
    DG: "Case ordered approved by court/notice ordered",
    DH: "Approved on service motion/notice ordered",
    DI: "Approval reaffirmed after DOS return/notice ordered",
    DJ: "Visa issued by DOS",
    EA: "Denial notice ordered",
    EA0: "Local office final decision",
    EAA: "Deny for some - order notice",
    EB: "Denial & certification notice ordered",
    EBA: "Deny for some and certify - order notice",
    EC: "Denial notice with finding of fraud ordered",
    ED: "Denial & certification notice with finding of fraud ordered",
    EE: "Case ordered denied by AAO",
    EF: "Case ordered denied by EOIR",
    EGA: "Revocation notice ordered",
    EGB: "Revocation notice with finding of fraud ordered",
    EGC: "Revocation & certification notice ordered",
    EGD: "Revocation & certification notice w/finding of fraud ordered",
    EH0: "Rescission",
    EHA: "Rescission notice ordered",
    EHA0: "Rescission filed",
    EHB: "Rescission notice with finding of fraud ordered",
    EHC: "Rescission & certification notice ordered",
    EHD: "Rescission & certification w/finding of fraud ordered",
    EI: "Denial of motion notice ordered",
    EJ: "Motion granted - denial of renewed case notice ordered",
    EK: "Withdrawal acknowledgment notice ordered",
    EL: "Abandonment denial notice ordered",
    EM: "Automatic termination per oi 103.2(o) notice ordered",
    EN: "Case terminated; status acquired through other means",
    EO: "Visa denied by DOS",
    EP: "Petition terminated by DOS",
    EQ: "Petition revoked by DOS",
    ER: "Service denial upheld by court",
    ERA0: "Court appeal filed",
    ERB0: "Svc directed let previous appvl stand",
    ES0: "Deny other",
    EW0: "Automatically revoke",
    EX: "System closure",
    EX0: "Appeal withdrawn - administrative",
    EY2: "Phase i decision changed to t",
    EZ: "Administrative close",
    FA: "Case return for additional evidence notice ordered",
    FAA: "Litigation case loaded",
    FAB: "Cis add confirmed",
    FB0: "Request evidence",
    FBA: "Initial evidence request notice ordered",
    FBB: "Additional evidence request notice ordered",
    FBC: "Initial and additional evidence requested notice ordered",
    FC: "Intent to revoke notice ordered",
    FCA0: "Intent to revoke - fraud",
    FCB0: "Intent to revoke - other",
    FD: "Intent to rescind notice ordered",
    FE: "Intent to deny notice ordered",
    FF0: "Sent to benefit fraud unit (BFU)",
    FF1: "Sent to fraud detection unit (FDU) for analysis",
    FF2: "Sent to national security adjudications unit for analysis",
    FFA: "Overseas investigation requested",
    FFB: "Domestic investigation requested",
    FG: "Non-USCIS advisory opinion requested",
    FG0: "Forwarded for service brief",
    FH: "Place in interview que",
    FHA: "Schedule case for asylum interview",
    FHB: "Ready for interview scheduling",
    FI: "Force schedule interview",
    FJ: "Interview scheduled/notice ordered",
    FKA: "Deschedule",
    FKB: "Cancel interview based on request",
    FL: "Failed to appear for interview or ADIT processing",
    FLR: "Return from law enforcement support center",
    FLS: "Sent to law enforcement support center",
    FM: "Reschedule interview",
    FN: "Fingerprint/agency checks ordered",
    FNA: "Fingerprint appointment notice ordered",
    FNB: "Fingerprints taken",
    FNC: "FD-258 sent to FBI",
    FND: "FD-258 rejected by FBI-immediate reject",
    FNE: "FD-258 rejected by FBI-unclassifiable",
    FNF: "FD-258 resent to FBI",
    FNG: "Fingerprint processing complete-ident",
    FNH: "Fingerprint processing complete-non-ident",
    FNI: "Fbisched fingerprint status adjusted",
    FO0: "Request file",
    FOA: "File transfer request ordered - processing not suspended",
    FOB: "File transfer request ordered - processing suspended",
    FP: "ADIT processing requested after approval",
    FQ: "Request ADIT re-processing/notice ordered",
    FQA: "Request for notice ordered",
    FQB: "Notice to appear ordered",
    FR: "Adjudication hold lifted",
    FS: "Adjudication hold placed",
    FSA0: "Request database checks",
    FT: "Processing hold lifted",
    FT0: "Officer processing begun",
    FTA0: "Database checks received",
    FU: "Eligible to file supplemental waiver or app.; notice ordered",
    FV: "Continued for civics and/or english retest; case on hold",
    FWA: "Terminate action to revoke",
    FWB: "Terminate action to rescind",
    FX0: "Extension for brief granted",
    FXA: "Terminate placement in interview que",
    FXX0: "Extension for brief denied",
    FY0: "Treat as motion",
    FYD: "Legalization phase 1 l.o. recommendation of denial",
    FYG: "Legalization phase 1 l.o. recommendation of grant",
    FZA: "T-1 waiting list",
    FZB: "Bona fide deferred action",
    FZC: "Bona fide in removal",
    HA: "Response to request notice to application/petition received",
    HA0: "Waiver request",
    HA1: "Imbra waiver approval",
    HA2: "Imbra waiver denial",
    HAP: "Reset premium proc. clock - evidence received",
    HB: "Notice returned as undeliverable",
    HC: "Investigative report/agency checks received",
    HCB0: "Ret from fraud unit normal process",
    HCC0: "Return from benefit fraud unit (BFU) with results",
    HCC1: "Return from fraud detection unit (FDU) with results",
    HD: "Correspondence received",
    HE: "Request to re-schedule interview received",
    HF: "ADIT processing completed",
    HG: "Interview conducted",
    HH: "Investigation or field review not accepted",
    HI: "I-89 received",
    HJ0: "File received",
    HK0: "Confirmed dau results received",
    IA0: "Proyesto san pablo/ INS note sent",
    IAA: "Receipt notice sent",
    IAAA: "Receipt notice w/request for I-89 processing sent",
    IAB: "Modified receipt notice 1 sent",
    IAC: "Modified receipt notice 2 sent",
    IAD: "Fee collected elsewhere receipt notice sent",
    IAE: "Fingerprint fee receipt notice sent",
    IAF: "Receipt letter emailed",
    IBA: "Fee suspense receipt notice sent",
    IBB: "Fee suspense - fee now required notice sent",
    IBC: "Fee suspense rejection notice sent",
    IBD: "Fee suspense removal notice sent",
    IBE: "Fingerprint billing notice sent",
    IBS1: "No system identified derogatory information",
    IBS2: "IBS2: Pending",
    IBS3: "IBS3: DNR (Does Not Relate)",
    IBS4: "IBS4: Resolved",
    IC: "Rejection notice sent",
    ICA: "Fingerprint fee deficiency notice sent",
    ID: "Resubmission acknowledgment notice sent",
    IEA: "Approval notice sent",
    IEB: "Certification approval notice sent",
    IEC: "Welcome notice sent",
    IEE: "Approval letter emailed",
    IFA: "Denial notice sent",
    IFAA: "Abandonment denial notice sent, incorrect fp fee",
    IFAB: "Abandonment denial notice sent, failure to appear for fp",
    IFAC: "Abandonment denial notice sent, fp appear. requests undeliverable",
    IFAD: "Abandonment denial notice sent, fingerprint fee not received",
    IFAE: "Abandonment denial notice sent, subj. abroad not submitted fp",
    IFAF: "Abandonment denial notice sent, subj. not suppl. deficiency data",
    IFB: "Certification denial notice sent",
    IG: "Duplicate notice sent",
    IH: "Amended notice sent",
    II: "Notice of intent to deny sent",
    IJ: "Independent cable sent or POE telephoned",
    IK: "Request for additional evidence sent",
    IKE: "Initial evidence requested via e-filing system",
    IKF: "Initial evidence reminder emailed",
    IKP: "Stop premium proc. clock - request for evidence sent",
    IL: "Return notice + case sent",
    IM: "Interview notice sent",
    IMAF: "Fingerprint appointment notice sent",
    IN: "ADIT notice sent",
    IO: "Reopening notice sent",
    IP: "Transfer notice sent",
    IQ: "Affirmation notice",
    IQB: "Bona fide deferred action notice sent",
    IQC: "Bona fide in removal notice sent",
    IR: "Revocation notice sent",
    IS: "Rescission notice sent",
    IT: "Withdrawal acknowledgment notice sent",
    IU: "Notice of intent to rescind sent",
    IV: "Notice of intent to revoke sent",
    IWA: "Check deficiency notice 1 sent",
    IWB: "Check deficiency notice 2 sent",
    IWC: "Check deficiency notice 3 sent",
    IWD: "Check deficiency rejection notice sent",
    IWE: "Check deficiency revocation notice sent",
    IWF: "Check deficiency on denial notice sent",
    IWG: "Bounced check correction not accepted notice sent",
    IXAA: "Interview cancellation by INS - notice sent",
    IXAB: "Interview cancellation per request - notice sent",
    IXB: "Continuation notice sent",
    IXC: "Notice to appear sent",
    IYA: "Intent to terminate status notice sent",
    IYB: "Status termination notice sent",
    IYC: "Status termination certification notice sent",
    IZ: "Litigation notice sent",
    IZB: "Litigation terminate mailer sent",
    IZZ: "Fy05 omnibus spending bill cap exemption",
    JA: "Eligibility notice sent",
    JB: "Fee refund invitation sent",
    JC: "Fax reply sent",
    JCA: "Customer inquiry response sent",
    JZ: "Notice generated",
    JZA: "I-90 attorney notice sent",
    KA: "Supervisory hold placed",
    KAA: "Supervisory hold/no inspector stamp",
    KAB: "Supervisory hold/no inspector signature",
    KAC: "Supervisory hold/no applicant signature",
    KAD: "Supervisory hold/i89 not attached",
    KAE: "Supervisory hold/missing biometric data",
    KAF: "Supervisory hold/missing biographic data",
    KAG: "Supervisory hold/no adjudicator stamp",
    KB0: "Hold otherwise removed",
    KBA: "Supervisory hold cleared - action confirmed",
    KBB: "Supervisory hold cleared - action cancelled",
    KBC: "Add. req approved by level 1, case hold awaiting level 2 approval",
    KBD: "Add. card request not approved by level 1 supv, action cancelled",
    KBE: "Add. card request approved by level 2 supv, action confirmed",
    KBF: "Add. card request not approved by level 2 supv, action cancelled",
    KC: "Quality review hold placed",
    KDA: "Quality review hold cleared - action confirmed",
    KDB: "Quality review hold cleared - action cancelled",
    KE: "Data changed in record",
    KEA: "Address change",
    KEAN: "A number change",
    KEB: "Date of birth change",
    KEN: "Name change",
    KF: "Case profile hold placed",
    KF0: "Execute profile",
    KG: "Case profile hold cleared",
    KH: "Pending litigation hold placed",
    KI: "Litigation hold cleared",
    KJ: "Optical record created",
    KK: "Previous action cancelled",
    KL: "Previous action cancelled - fee to be returned",
    KM: "Paper record destroyed",
    KN: "Paper record archived",
    KO: "Petition shipped to DOS after approval or reaffirmation",
    KP: "Petition shipped by DOS to consulate",
    KQ: "Previous action voided",
    KR0: "AAO conversion record",
    KSB: "Class SB1 - processing complete",
    LAA: "Card request sent to ICPS print server",
    LAB: "Card order corrected or verified and resent to ICF",
    LBA: "Card order received at ICF",
    LC: "Card order returned to ordering office for verification/correct.",
    LDA: "Card produced",
    LDB: "Card destroyed; did not meet specifications",
    LEA: "Card mailed to applicant",
    LEB: "Card mailed to amc",
    LEC: "Card personally given to applicant",
    LFA: "Card returned as undeliverable",
    LFB: "Card destroyed since undeliverable",
    LFC: "Card not delivered and not returned",
    LGA: "Card returned with correspondence",
    LGB: "Card destroyed since returned with correspondence",
    LIC: "Fingerprint not readable",
    LLBB: "I-89 received no companion electronic record",
    LLBC: "Electronic record received, no companion I-89",
    LLBD: "Visa or adj. record received, no companion I-89",
    LLBE: "ICF does not process SB1 visas",
    LLGA: "Applicant signature does not meet specifications",
    LLGB: "No applicant signature on I-89 and not shown as waived",
    LLH: "Photographs do not meet specifications",
    LLIA: "Fingerprint not readable",
    LLIB: "Fingerprint missing and not under age or waived",
    LLJA: "I-89 damaged and cannot be used",
    LLJB: "Photographs damaged and cannot be used",
    LLKA: "Card order data inconsistent with other records",
    LLKB: "Other records indicate applicant has naturalized",
    LLKC: "A# previously used on card issued to someone else",
    LLKD: "Discrepancy in A# on material submitted",
    LLKE: "DOB and adj/admission date incompatible",
    LLKF: "Wrong side of I-89 completed for this transaction",
    LLKG: "Necessary data for this type card order missing or illegible",
    LLKH: "Subjects conditional period has expired",
    LLKI: "Removal of conditional status appears premature",
    LLKJ: "Admission code and date of admission incompatible",
    LLKK: "Data and photo clearly incompatible",
    LLLA: "Verifying signature and data missing, incomplete or illegible",
    LLLB: "Admission data or admission stamp illegible on visa",
    LLLC: "Wrong issue of card returned with card order",
    LLM: "Card order appears to be duplicate",
    LM: "Duplicate card order",
    LN: "Fingerprint determined to be best available",
    LO: "Card not produced since conditional status expires within 60 days",
    LPA: "Card order withdrawn",
    LSP: "Stop card production",
    M01: "No photo available",
    M01F: "Fingerprint not waived",
    M01S: "Signature not waived",
    M02: "Improper photo",
    M02S: "Improper signature",
    M03: "Photo mismatch",
    M03S: "Signature mismatch",
    M04: "Data mismatch",
    M05: "Bad scan",
    M06: "Bad card print",
    M07: "Bad diecut",
    M08: "Bad lamination",
    M09: "Bad stock",
    M10: "Book number mismatch",
    M11: "Mrz not readable",
    M201: "Scan successful",
    M202: "Sent to printer",
    M203: "Under supervisor review",
    M207: "Good card quality",
    MA: "Card completed",
    MA0: "EAD signature card printed",
    MA70: "Biometrics received from ASC",
    MA80: "Card request sent to ICPS",
    MA90: "Bad/missing data in card request(e.g., address missing)",
    MA91: "Bad/missing data file during card production",
    MA92: "Bad/missing data in stream",
    MA93: "Duplicate receipt number in same prodreq.dat",
    MA94: "Duplicate application id received while card in production",
    MA95: "Unknown return address",
    MA96: "Ocr-b field missing(blank)",
    MA97: "Missing card media or card format in prodreq.dat",
    MA98: "Reserved for future ICPS use",
    MA99: "Reserved for future ICPS use",
    MBA: "Reentry permit produced",
    MBB: "Refugee travel document produced",
    MBC: "Advance parole document produced",
    MCA: "Naturalization certificate produced",
    MCB: "Citizenship certificate produced",
    MCC: "Repatriation certificate produced",
    MCD: "Declaration of intent produced",
    MCE: "Special certificate of naturalization produced",
    MDA: "Document pending destruction",
    MDB: "Document destroyed, did not meet specifications",
    MEA: "Document mailed to applicant",
    MEBA: "Document mailed to domestic office for distribution",
    MEBB: "Document mailed to overseas office or DOS for distribution",
    MEC: "Document personally given to applicant",
    MFA: "Document returned as undeliverable",
    MFB: "Document destroyed since undeliverable",
    MFC: "Document filed since undeliverable",
    MGA: "Re-entry permit voided",
    MGB: "Refugee travel document voided",
    MI: "Interim 13(d) EAD card produced off-system",
    MO: "EAD not produced since adjustment granted",
    NA: "OSC ordered",
    NB: "OSC produced",
    NC: "OSC served",
    ND: "OSC returned as undeliverable",
    NE: "OSC cancelled",
    NF: "Bond posted",
    NG: "Bond cancelled",
    NHA: "English proficiency demonstrated for natz. purposes",
    NHB: "Civics proficiency demonstrated for natz. purposes",
    NHC: "English and civics proficiency both demonstrated for natz. purp.",
    NI: "Intention to terminate status notice ordered",
    NJA: "Status termination notice ordered",
    NJB: "Status termination certification notice ordered",
    NK: "Automatic invitation to file for next step of staged benefit no",
    OA: "Appeal sustained",
    OB: "Appeal dismissed",
    OC: "Case remanded",
    OD: "Extension for brief granted",
    OD0: "Decision affirmed on appeal/cert.",
    ODD0: "Decision reversed on appeal/cert.",
    OE: "Extension for brief denied",
    OF: "Appeal terminated",
    OG: "Appeal withdrawn",
    OH: "Certified decision affirmed",
    OHA: "Certified approval affirmed",
    OHB: "Certified denial affirmed",
    OI: "Certified decision reversed",
    OIA: "Certified approval reversed/case denied",
    OIB: "Certified denial reversed/case approved",
    PA: "Case marked as premium processing",
    PAA: "Premium processing clock started",
    PAAM: "Premium processing clock started manually",
    PAB: "Premium processing clock stopped",
    PABM: "Premium processing clock stopped manually",
    PAC: "Premium processing clock date changed",
    PB: "Pre-certification marked",
    PC: "Pre-certification unmarked",
    QAA: "FBI name check result - no record (nr)",
    QAB: "FBI name check result - pending (ip)",
    QAC: "FBI name check result - error (e)",
    QAD: "FBI name check result - duplicate (d)",
    QAE: "FBI name check result - positive response (pr)",
    QAF: "FBI name check result - resubmit name check request (rs)",
    RH: "Applicant is code h",
    RO: "Applicant is code o",
    TA: "Pre-adjudicated - under review",
    WK: "Appeal filed",
    WL: "I-698 appeal filed"
  };

  // src/domain/share.ts
  var shareZones = [
    { id: "UTC", label: ["UTC", "UTC"] },
    { id: "America/New_York", label: ["US Eastern", "EE. UU. Este"] },
    { id: "America/Chicago", label: ["US Central", "EE. UU. Centro"] },
    { id: "America/Denver", label: ["US Mountain", "EE. UU. Montaña"] },
    { id: "America/Los_Angeles", label: ["US Pacific", "EE. UU. Pacífico"] }
  ];
  var receiptPattern = /(?<![A-Za-z0-9])[A-Za-z]{3}[-\s]?[\d*](?:-?\d){9}(?![A-Za-z0-9])/g;
  var trackingPattern = /(?<![A-Za-z0-9])(?:[A-Za-z]{2}\d{9}US|420(?:\s?\d){23,31}|9(?:\s?\d){19,25})(?![A-Za-z0-9])/gi;
  function scrub(value) {
    if (!value) return void 0;
    const cleaned = value.replace(receiptPattern, "[redacted]").replace(trackingPattern, "[redacted]").replace(/\s+/g, " ").trim();
    return cleaned || void 0;
  }
  function zonedParts(date2, zone) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short"
    }).formatToParts(date2);
    const get = (type2) => parts.find((part) => part.type === type2)?.value ?? "";
    const hour = get("hour") === "24" ? "00" : get("hour");
    const day = `${get("year")}-${get("month")}-${get("day")}`;
    const tz = zone === "UTC" ? "UTC" : get("timeZoneName") || zone;
    return { day, stamp: `${day} ${hour}:${get("minute")} ${tz}` };
  }
  function formatValue(value, zone) {
    const parsed = parseDate(value);
    if (!parsed) return void 0;
    if (parsed.timed && parsed.zoned) {
      const { day, stamp: stamp2 } = zonedParts(parsed.date, zone);
      return { day, stamp: stamp2, sortAt: parsed.date.getTime(), timed: true };
    }
    return {
      day: parsed.day,
      stamp: parsed.day,
      sortAt: Date.parse(`${parsed.day}T00:00:00Z`),
      timed: false
    };
  }
  function bestDate(...values) {
    return values.find((value) => parseDate(value));
  }
  function dayOffset(day, filedDay, lang) {
    if (!day || !filedDay) return void 0;
    const delta = Math.round((Date.parse(day) - Date.parse(filedDay)) / 864e5);
    if (delta < 0) return void 0;
    if (delta === 0) return lang === "es" ? "Día 0" : "Day 0";
    return `+${delta}d`;
  }
  function shareTimeline(entry, { lang, zone, now = /* @__PURE__ */ new Date() }) {
    const t = language(lang);
    const d = entry.detail.last?.value;
    const s = entry.status.last?.value;
    const formCode = safeForm(entry);
    const channel = scrub(d?.elisChannelType);
    const premium = d?.isPremiumProcessed ?? s?.isPremiumProcessed;
    const filedRaw = filed(entry);
    const filedDay = formatValue(filedRaw, zone)?.day;
    const todayDay = zonedParts(now, zone).day;
    const elapsed = filedDay ? Math.round((Date.parse(todayDay) - Date.parse(filedDay)) / 864e5) : void 0;
    const { office, saved } = reportedOffice(entry);
    const officeText = scrub(officeLabel(office));
    const currentTitle = scrub(
      lang === "es" && s?.statusTitleSpanish || s?.statusTitle || s?.statusTitleSpanish
    );
    const currentStatusDay = formatValue(s?.currentActionCodeDate, zone)?.day;
    const latestUpdateRaw = bestDate(d?.updatedAtTimestamp, d?.updatedAt, s?.modifiedDate);
    const latestUpdate = formatValue(latestUpdateRaw, zone);
    const header = [
      [
        formCode ? `${t("Form", "Formulario")} ${formCode}` : t("USCIS Case", "Caso USCIS"),
        channel,
        premium === true ? t("Premium processing", "Procesamiento prioritario") : void 0
      ].filter(Boolean).join(" · ")
    ];
    if (filedDay) {
      const age = elapsed == null || elapsed < 0 ? void 0 : elapsed === 0 ? t("today", "hoy") : elapsed === 1 ? t("1 day", "1 día") : `${elapsed} ${t("days", "días")}`;
      header.push(`${t("Filed", "Presentado")}: ${filedDay}${age ? ` (${age})` : ""}`);
    }
    if (officeText) {
      header.push(
        `${saved ? t("Last known office", "Última oficina conocida") : t("Current office", "Oficina actual")}: ${officeText}`
      );
    }
    if (currentTitle) {
      header.push(
        `${t("Current status", "Estado actual")}: ${currentTitle}${currentStatusDay ? ` (${currentStatusDay})` : ""}`
      );
    }
    if (latestUpdate) {
      header.push(`${t("Last API update", "Última actualización API")}: ${latestUpdate.stamp}`);
    }
    const items = [];
    const coveredStamps = /* @__PURE__ */ new Set();
    const coveredDays = /* @__PURE__ */ new Set();
    if (filedDay) {
      coveredDays.add(filedDay);
      items.push({
        sortAt: Date.parse(`${filedDay}T00:00:00Z`),
        order: 0,
        day: filedDay,
        stamp: filedDay,
        text: channel ? `${t("Case filed", "Caso presentado")} (${channel})` : t("Case filed", "Caso presentado")
      });
    }
    const statusTitlesByCode = /* @__PURE__ */ new Map();
    const seenStatuses = /* @__PURE__ */ new Set();
    function addStatus(record) {
      const title = scrub(
        lang === "es" && record.statusTitleSpanish || record.statusTitle || record.statusTitleSpanish
      );
      const code = scrub(record.actionCode);
      if (code && title) {
        const set = statusTitlesByCode.get(code) ?? /* @__PURE__ */ new Set();
        set.add(title);
        statusTitlesByCode.set(code, set);
      }
      if (!title && !code) return;
      const formatted = formatValue(record.date, zone);
      const key = JSON.stringify([formatted?.day ?? "", code ?? "", title ?? ""]);
      if (seenStatuses.has(key)) return;
      seenStatuses.add(key);
      if (formatted) {
        coveredStamps.add(formatted.stamp);
        coveredDays.add(formatted.day);
      }
      const label3 = title ? `${t("Status", "Estado")}: ${title}${code ? ` [${code}]` : ""}` : `${t("Status", "Estado")} [${code}]`;
      items.push({
        sortAt: formatted?.sortAt ?? Number.POSITIVE_INFINITY,
        order: 1,
        day: formatted?.day,
        stamp: formatted?.stamp,
        text: label3
      });
    }
    if (s) {
      const current = currentStatus(s);
      if (current) addStatus(current);
      for (const row of s.historicalCaseStatuses ?? []) addStatus(row);
      for (const row of entry.earlierStatuses ?? []) addStatus(row);
    }
    for (const n of noticesOf(entry)?.value ?? []) {
      const issued = formatValue(n.generationDate, zone);
      const apptDay = formatValue(n.appointmentDateTime, zone)?.day;
      const primary = issued ?? (apptDay ? formatValue(apptDay, zone) : void 0);
      if (!primary) continue;
      const category = scrub(n.actionType) ?? t("Notice", "Aviso");
      const apptNote = apptDay ? ` (${t("Appointment date", "Fecha de cita")}: ${apptDay})` : "";
      items.push({
        sortAt: primary.sortAt,
        order: 2,
        day: primary.day,
        stamp: primary.day,
        text: `${t("Notice", "Aviso")}: ${category}${apptNote}`
      });
    }
    for (const r of d?.evidenceRequests ?? entry.omittedDetail?.evidenceRequests ?? []) {
      const issued = formatValue(r.generationDate, zone);
      const deadline = formatValue(r.expirationDate, zone)?.day;
      const primary = issued ?? (deadline ? formatValue(deadline, zone) : void 0);
      if (primary) {
        const category = scrub(r.actionType) ?? t("Evidence request", "Solicitud de evidencia");
        const deadlineNote = deadline ? ` (${t("Deadline", "Fecha límite")}: ${deadline})` : "";
        items.push({
          sortAt: primary.sortAt,
          order: 3,
          day: primary.day,
          stamp: primary.day,
          text: `${category}${deadlineNote}`
        });
      }
      const response = formatValue(r.latestResponseDate, zone);
      if (response) {
        items.push({
          sortAt: response.sortAt,
          order: 3,
          day: response.day,
          stamp: response.stamp,
          text: t("Evidence response recorded", "Respuesta de evidencia registrada")
        });
      }
    }
    for (const { event: e } of eventObservations(entry)) {
      const code = scrub(e.eventCode);
      const supplied = scrub(e.eventDescription);
      const titles = code ? statusTitlesByCode.get(code) : void 0;
      const matchedStatus = titles?.size === 1 ? titles.values().next().value : void 0;
      const dict = code && Object.hasOwn(meanings, code) ? meanings[code] : void 0;
      const desc = supplied ?? dict ?? matchedStatus;
      if (!code && !desc) continue;
      const occurred = formatValue(bestDate(e.eventTimestamp, e.eventDateTime), zone);
      const latest = formatValue(
        bestDate(e.updatedAtTimestamp, e.updatedAt, e.createdAtTimestamp, e.createdAt),
        zone
      );
      const primary = occurred && latest ? latest.sortAt > occurred.sortAt ? latest : occurred : occurred ?? latest;
      if (occurred) {
        coveredStamps.add(occurred.stamp);
        coveredDays.add(occurred.day);
      }
      if (latest) {
        coveredStamps.add(latest.stamp);
        coveredDays.add(latest.day);
      }
      const evOffice = scrub(officeLabel(e));
      let text2 = code ? desc ? `${t("API event", "Evento API")} [${code}]: ${desc}` : `${t("API event", "Evento API")} [${code}]` : `${t("API event", "Evento API")}: ${desc}`;
      if (evOffice) text2 += ` · ${evOffice}`;
      if (occurred && latest && primary === latest && latest.stamp !== occurred.stamp) {
        text2 += ` (${t("event", "evento")}: ${occurred.stamp})`;
      }
      items.push({
        sortAt: primary?.sortAt ?? Number.POSITIVE_INFINITY,
        order: 4,
        day: primary?.day,
        stamp: primary?.stamp,
        text: text2
      });
    }
    const updateCandidates = [];
    for (const batch of entry.journal) {
      const { day } = zonedParts(new Date(batch.at), zone);
      for (const change of batch.changes) {
        if (change.kind === "office") {
          const before = scrub(change.before);
          const after = scrub(change.after);
          const move = [before, after].filter(Boolean).join(" → ");
          if (move) {
            items.push({
              sortAt: batch.at,
              order: 5,
              day,
              stamp: day,
              text: `${t("Reported office changed", "Cambio de oficina indicada")}: ${move}`
            });
          }
        } else if (change.kind === "updated") {
          if (change.before) updateCandidates.push(change.before);
          if (change.after) updateCandidates.push(change.after);
        } else if (change.kind === "indicator") {
          const acked = change.fields?.find(
            (f) => f.key === "ackedByAdjudicatorAndCms" && f.after === "true"
          );
          if (acked) {
            items.push({
              sortAt: batch.at,
              order: 5,
              day,
              stamp: day,
              text: t(
                "API flag: Adjudicator & CMS acknowledged",
                "Indicador API: Acuse del adjudicador y CMS"
              )
            });
          }
        }
      }
    }
    if (latestUpdateRaw) updateCandidates.push(latestUpdateRaw);
    const seenUpdates = /* @__PURE__ */ new Set();
    for (const raw of updateCandidates) {
      const formatted = formatValue(raw, zone);
      if (!formatted) continue;
      if (seenUpdates.has(formatted.stamp)) continue;
      if (formatted.timed ? coveredStamps.has(formatted.stamp) : coveredDays.has(formatted.day))
        continue;
      seenUpdates.add(formatted.stamp);
      items.push({
        sortAt: formatted.sortAt,
        order: 6,
        day: formatted.day,
        stamp: formatted.stamp,
        text: t(
          "API record updated (no status change)",
          "Registro API actualizado (sin cambio de estado)"
        )
      });
    }
    items.sort((a, b) => a.sortAt - b.sortAt || a.order - b.order);
    if (!items.length) return header.join("\n");
    const lines = items.map((item) => {
      const offset = dayOffset(item.day, filedDay, lang);
      const whenPart = item.stamp ?? t("Date unknown", "Fecha desconocida");
      return `- ${whenPart}${offset ? ` (${offset})` : ""} — ${item.text}`;
    });
    return [...header, "", t("Timeline", "Cronología"), ...lines].join("\n");
  }

  // src/domain/timeline.ts
  function bestDate2(...values) {
    return values.find((value) => parseDate(value)) || values.find(Boolean);
  }
  function eventTimes(dates) {
    const times = /* @__PURE__ */ new Map();
    for (const kind of ["date", "recorded", "updated"]) {
      const value = dates[kind];
      const at = parseDate(value)?.date.getTime();
      if (!value || at == null) continue;
      const same = times.get(at);
      if (!same) times.set(at, { kind, value, at });
      else if (same.kind === "recorded" && kind === "updated") same.kind = "recordedAndUpdated";
    }
    return [...times.values()].sort((a, b) => b.at - a.at);
  }
  function time2(row) {
    return row.observedAt ?? row.eventTimes?.[0]?.at ?? parseDate(row.date)?.date.getTime() ?? row.firstSeenAt ?? Number.NEGATIVE_INFINITY;
  }
  function timeline(entry, lang) {
    const s = entry.status.last?.value;
    const d = entry.detail.last?.value;
    const t = language(lang);
    const rows = [];
    const descriptions = /* @__PURE__ */ new Map();
    function status2(item, current, previous = false) {
      const title = lang === "es" && item.statusTitleSpanish || item.statusTitle || item.statusTitleSpanish || lang === "es" && item.statusTextSpanish || item.statusText || item.statusTextSpanish || item.description || item.text;
      if (item.actionCode && title) {
        const titles = descriptions.get(item.actionCode) ?? /* @__PURE__ */ new Set();
        titles.add(title);
        descriptions.set(item.actionCode, titles);
      }
      rows.push({
        kind: "status",
        type: current ? t("Current status", "Estado actual") : t("Status history", "Historial de estados"),
        title: title || t("Status without a title", "Estado sin título"),
        date: item.date,
        code: item.actionCode,
        previous: previous || !!entry.status.error,
        office: officeLabel(item),
        fields: fieldsOf(void 0, item)
      });
    }
    if (s) {
      const current = currentStatus(s);
      if (current) status2(current, true);
      for (const item of s.historicalCaseStatuses ?? []) status2(item, false);
      for (const item of entry.earlierStatuses ?? []) status2(item, false, true);
    }
    for (const [index, { event: e, firstSeenAt }] of eventObservations(entry).entries()) {
      const code = e.eventCode || "";
      const titles = descriptions.get(code);
      const known2 = titles?.size === 1 ? titles.values().next().value : void 0;
      const definition = Object.hasOwn(meanings, code) ? meanings[code] : null;
      const dates = {
        date: bestDate2(e.eventTimestamp, e.eventDateTime),
        recorded: bestDate2(e.createdAtTimestamp, e.createdAt),
        updated: bestDate2(e.updatedAtTimestamp, e.updatedAt)
      };
      rows.push({
        kind: "event",
        type: t("Event", "Evento"),
        titleSource: e.eventDescription ? void 0 : definition ? "dictionary" : known2 ? "status" : void 0,
        title: e.eventDescription || definition || known2 || t("Untranslated event", "Evento sin traducción"),
        ...dates,
        eventTimes: eventTimes(dates),
        firstSeenAt,
        previous: !!entry.detail.error || index >= (d?.events?.length ?? 0),
        code,
        office: officeLabel(e),
        fields: fieldsOf(void 0, e)
      });
    }
    const filing = bestDate2(d?.submissionTimestamp, d?.submissionDate, s?.submittedDate);
    if (filing)
      rows.push({
        kind: "record",
        type: t("Filing", "Presentación"),
        title: t("Case submitted", "Caso presentado"),
        date: filing,
        fields: fieldsOf(void 0, { ...d, submittedDate: s?.submittedDate }, [
          "submissionTimestamp",
          "submissionDate",
          "submittedDate",
          "elisChannelType",
          "formName"
        ]),
        code: d?.formType || s?.formType
      });
    const updated = bestDate2(d?.updatedAtTimestamp, d?.updatedAt);
    if (updated)
      rows.push({
        kind: "record",
        type: t("Case record", "Registro del caso"),
        title: t("Record updated", "Registro actualizado"),
        date: updated,
        fields: fieldsOf(void 0, d, ["updatedAt", "updatedAtTimestamp"])
      });
    if (s?.modifiedDate)
      rows.push({
        kind: "record",
        type: t("Status record", "Registro de estado"),
        title: t("Status updated", "Estado actualizado"),
        date: s.modifiedDate
      });
    for (const n of noticesOf(entry)?.value ?? []) {
      const info = { previous: !!entry.detail.error || !d?.notices, fields: fieldsOf(void 0, n) };
      rows.push({
        ...info,
        kind: "notice",
        type: t("Notice", "Aviso"),
        title: n.actionType || t("Notice issued", "Aviso emitido"),
        date: n.generationDate
      });
      if (n.appointmentDateTime)
        rows.push({
          ...info,
          kind: "appointment",
          type: t("Scheduled date", "Fecha programada"),
          title: t("Appointment", "Cita"),
          date: n.appointmentDateTime
        });
    }
    for (const r of d?.evidenceRequests ?? entry.omittedDetail?.evidenceRequests ?? []) {
      const info = {
        kind: "evidence",
        type: t("Evidence", "Evidencia"),
        previous: !!entry.detail.error || !d?.evidenceRequests,
        fields: fieldsOf(void 0, r)
      };
      rows.push({
        ...info,
        title: r.actionType || t("Request issued", "Solicitud emitida"),
        date: r.generationDate
      });
      if (r.expirationDate)
        rows.push({
          ...info,
          title: t("Reported deadline", "Plazo indicado"),
          date: r.expirationDate
        });
      if (r.latestResponseDate)
        rows.push({
          ...info,
          title: t("Latest response recorded", "Última respuesta registrada"),
          date: r.latestResponseDate
        });
    }
    for (const doc of entry.documents.last?.value ?? [])
      rows.push({
        kind: "document",
        type: doc.sourceType || t("Document", "Documento"),
        title: doc.type || doc.fileName || t("Document", "Documento"),
        date: doc.createDate,
        previous: !!entry.documents.error,
        fields: fieldsOf(void 0, doc)
      });
    for (const batch of entry.journal) {
      for (const change of batch.changes) {
        const fields = changeFields(change);
        const isEvent = change.kind.startsWith("event");
        const code = isEvent ? describeChange(change, lang) : void 0;
        let description = isEvent ? void 0 : describeChange(change, lang);
        if (isEvent) {
          const revised = fields.find((f) => f.key !== "eventCode" && f.key !== "eventId");
          const eventDate = fields.find(
            (f) => f.key === "eventTimestamp" || f.key === "eventDateTime"
          );
          const date2 = eventDate?.after || eventDate?.before;
          if ((change.kind === "eventUpdated" || change.kind === "eventRestored") && revised)
            description = [label(revised.key, lang), fieldText(revised, lang)].join(" · ");
          else if (date2)
            description = [t("Event date", "Fecha del evento"), when(date2, lang, true)].join(" · ");
        }
        rows.push({
          kind: change.kind === "office" ? "office" : "change",
          type: change.kind === "office" ? t("Office", "Oficina") : change.source === "status" ? t("Status change", "Cambio de estado") : change.source === "detail" ? t("Case change", "Cambio del caso") : t("Change", "Cambio"),
          title: t(...changeLabels[change.kind]),
          code,
          description,
          fields,
          change,
          observedAt: batch.at,
          unread: batch.number > entry.seen
        });
      }
    }
    return rows.map((row) => ({ row, at: time2(row) })).sort((a, b) => b.at - a.at).map(({ row }) => row);
  }

  // src/ui/Timeline.tsx
  function precise(value, lang) {
    const parsed = parseDate(value);
    return parsed?.timed ? parsed.date.toLocaleString(lang, { dateStyle: "medium", timeStyle: "medium" }) : when(value, lang);
  }
  function EventStamp({ time: time3 }) {
    const { t, lang } = usePrefs();
    const parsed = parseDate(time3.value);
    if (!parsed) return null;
    const labels = {
      date: parsed.timed ? t("Event time", "Hora del evento") : t("Event date", "Fecha del evento"),
      recorded: t("Recorded", "Registrado"),
      updated: t("Record updated", "Registro actualizado"),
      recordedAndUpdated: t("Recorded and updated", "Registrado y actualizado")
    };
    const zoned = parsed.timed && parsed.zoned;
    const local = zoned ? parsed.date.toLocaleString(lang, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "short"
    }) : precise(time3.value, lang);
    const utc = parsed.date.toISOString();
    return /* @__PURE__ */ createVNode2("span", { class: "event-stamp", "data-time": time3.kind, children: [
      labels[time3.kind],
      /* @__PURE__ */ createVNode2("span", { class: "stamp-separator", children: " · " }),
      /* @__PURE__ */ createVNode2("time", { title: time3.value, dateTime: zoned ? utc : parsed.timed ? void 0 : parsed.day, children: local }),
      zoned && utc.slice(0, 10) !== parsed.day && /* @__PURE__ */ createVNode2("span", { class: "utc-time", children: [
        parsed.date.toLocaleString(lang, {
          timeZone: "UTC",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23"
        }),
        " ",
        "UTC"
      ] })
    ] });
  }
  function Item({ item }) {
    const { t, lang, hide: hide2 } = usePrefs();
    const observed = item.observedAt != null;
    const [latest, ...earlier] = item.eventTimes ?? [];
    const seen = item.firstSeenAt != null ? [
      t("First seen by CaseLedger", "Detectado por CaseLedger"),
      stamp(item.firstSeenAt, lang)
    ].join(" ") : void 0;
    const date2 = item.observedAt != null ? stamp(item.observedAt, lang) : parseDate(item.date) ? precise(item.date, lang) : t("Date not supplied", "Sin fecha indicada");
    const fields = item.fields ?? [];
    return /* @__PURE__ */ createVNode2("li", { "data-kind": item.kind, "data-observed": observed, children: [
      /* @__PURE__ */ createVNode2("div", { class: "line timeline-meta", children: [
        latest ? /* @__PURE__ */ createVNode2(EventStamp, { time: latest }) : seen ? /* @__PURE__ */ createVNode2("span", { children: seen }) : /* @__PURE__ */ createVNode2("span", { children: [
          observed ? t("Observed", "Detectado") : "USCIS",
          " · ",
          date2
        ] }),
        /* @__PURE__ */ createVNode2("span", { class: "timeline-type", children: item.type }),
        item.unread && /* @__PURE__ */ createVNode2("span", { class: "badge", children: t("New", "Nuevo") })
      ] }),
      /* @__PURE__ */ createVNode2("h4", { children: [
        item.title,
        !hide2 && item.code && /* @__PURE__ */ createVNode2(Fragment, { children: [
          " ",
          /* @__PURE__ */ createVNode2("code", { children: item.code })
        ] })
      ] }),
      !hide2 && item.description && /* @__PURE__ */ createVNode2("p", { class: "timeline-value", children: item.description }),
      !hide2 && item.office && /* @__PURE__ */ createVNode2("p", { children: [
        t("Reported office", "Oficina indicada"),
        " · ",
        item.office
      ] }),
      earlier.map((time3) => /* @__PURE__ */ createVNode2("small", { children: /* @__PURE__ */ createVNode2(EventStamp, { time: time3 }) }, time3.kind)),
      item.kind === "event" && !parseDate(item.date) && /* @__PURE__ */ createVNode2("small", { children: t("Event date not supplied", "Sin fecha del evento") }),
      item.previous && /* @__PURE__ */ createVNode2("small", { children: t("From an earlier check", "De una consulta anterior") }),
      !hide2 && (!!fields.length || item.change?.recordId || seen) && /* @__PURE__ */ createVNode2("details", { children: [
        /* @__PURE__ */ createVNode2("summary", { children: observed ? t("Change details", "Detalles del cambio") : t("Record details", "Detalles del registro") }),
        latest && seen && /* @__PURE__ */ createVNode2("small", { children: seen }),
        /* @__PURE__ */ createVNode2("dl", { children: [
          item.titleSource && /* @__PURE__ */ createVNode2("div", { children: [
            /* @__PURE__ */ createVNode2("dt", { children: t("Title source", "Origen del título") }),
            /* @__PURE__ */ createVNode2("dd", { children: item.titleSource === "status" ? t(
              "CaseLedger used the title of a case status with the same event code.",
              "CaseLedger usó el título de un estado del caso con el mismo código de evento."
            ) : t("NIEM event code dictionary", "Diccionario de códigos de eventos NIEM") })
          ] }),
          item.change?.recordId && !fields.some((f) => f.key === "eventId") && /* @__PURE__ */ createVNode2("div", { children: [
            /* @__PURE__ */ createVNode2("dt", { children: label("eventId", lang) }),
            /* @__PURE__ */ createVNode2("dd", { children: item.change.recordId })
          ] }),
          fields.map((f) => /* @__PURE__ */ createVNode2("div", { children: [
            /* @__PURE__ */ createVNode2("dt", { children: label(f.key, lang) }),
            /* @__PURE__ */ createVNode2("dd", { children: [
              fieldText(f, lang),
              observed && f.before != null && f.after == null && /* @__PURE__ */ createVNode2("span", { class: "muted", children: [
                " · ",
                t("No longer listed", "Ya no figura")
              ] })
            ] })
          ] }, f.key))
        ] })
      ] })
    ] });
  }
  function Timeline({ row, now }) {
    const { t, lang, hide: hide2 } = usePrefs();
    const [filter, setFilter] = useState("all");
    const [sharing, setSharing] = useState(false);
    const [zone, setZone] = useState("UTC");
    const items = useMemo(() => timeline(row, lang), [row, lang]);
    const shared = useMemo(
      () => sharing && !hide2 ? shareTimeline(row, { lang, zone, now }) : "",
      [sharing, hide2, row, lang, zone, now]
    );
    useEffect(() => {
      if (!sharing || hide2) return;
      function onKey(e) {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        document.removeEventListener("keydown", onKey, true);
        setSharing(false);
      }
      document.addEventListener("keydown", onKey, true);
      return () => document.removeEventListener("keydown", onKey, true);
    }, [sharing, hide2]);
    const changes = items.filter((item) => item.change);
    const filters = [
      { key: "all", name: t("All", "Todos"), rows: items },
      { key: "changes", name: t("Changes", "Cambios"), rows: changes },
      {
        key: "events",
        name: t("Events", "Eventos"),
        rows: items.filter((item) => item.kind === "event")
      },
      {
        key: "offices",
        name: t("Offices", "Oficinas"),
        rows: items.filter((item) => item.kind === "office")
      }
    ];
    const current = filters.find((f) => f.key === filter) ?? filters[0];
    const visible = hide2 ? changes : current.rows;
    return /* @__PURE__ */ createVNode2("section", { class: "history", children: [
      /* @__PURE__ */ createVNode2("div", { class: "line spread", children: [
        /* @__PURE__ */ createVNode2("h3", { children: t("Case timeline", "Cronología del caso") }),
        !hide2 && /* @__PURE__ */ createVNode2("div", { class: "line timeline-actions", children: [
          /* @__PURE__ */ createVNode2(
            "button",
            {
              type: "button",
              class: "subtle share-toggle",
              "aria-expanded": sharing,
              "aria-pressed": sharing,
              onClick: () => setSharing((v) => !v),
              children: [
                /* @__PURE__ */ createVNode2(Icon, { name: "share" }),
                t("Share timeline", "Compartir cronología")
              ]
            }
          ),
          /* @__PURE__ */ createVNode2("div", { class: "filters timeline-filters", children: filters.map((f) => /* @__PURE__ */ createVNode2(
            "button",
            {
              type: "button",
              "aria-pressed": f === current,
              onClick: () => setFilter(f.key),
              children: [
                f.name,
                " ",
                /* @__PURE__ */ createVNode2("span", { children: f.rows.length })
              ]
            },
            f.key
          )) })
        ] })
      ] }),
      sharing && !hide2 && /* @__PURE__ */ createVNode2("div", { class: "share-backdrop", children: [
        /* @__PURE__ */ createVNode2(
          "button",
          {
            type: "button",
            class: "share-dismiss",
            tabIndex: -1,
            "aria-label": t("Dismiss share preview", "Cerrar vista previa"),
            onClick: () => setSharing(false)
          }
        ),
        /* @__PURE__ */ createVNode2("section", { class: "share-popover", "aria-label": t("Share timeline", "Compartir cronología"), children: [
          /* @__PURE__ */ createVNode2("div", { class: "line spread share-head", children: [
            /* @__PURE__ */ createVNode2("h4", { children: t("Share timeline", "Compartir cronología") }),
            /* @__PURE__ */ createVNode2("div", { class: "line share-controls", children: [
              /* @__PURE__ */ createVNode2("label", { class: "share-zone", children: [
                /* @__PURE__ */ createVNode2("span", { children: t("Time zone", "Zona horaria") }),
                /* @__PURE__ */ createVNode2("span", { class: "select-wrap", children: [
                  /* @__PURE__ */ createVNode2(
                    "select",
                    {
                      value: zone,
                      onChange: (e) => setZone(e.currentTarget.value),
                      children: shareZones.map((z) => /* @__PURE__ */ createVNode2("option", { value: z.id, children: t(z.label[0], z.label[1]) }, z.id))
                    }
                  ),
                  /* @__PURE__ */ createVNode2(Icon, { name: "chevronDown" })
                ] })
              ] }),
              /* @__PURE__ */ createVNode2(
                "button",
                {
                  type: "button",
                  class: "subtle share-close",
                  "aria-label": t("Close share preview", "Cerrar vista previa"),
                  onClick: () => setSharing(false),
                  children: /* @__PURE__ */ createVNode2(Icon, { name: "close" })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ createVNode2("pre", { class: "share-preview", children: shared }),
          /* @__PURE__ */ createVNode2("div", { class: "line spread share-foot", children: [
            /* @__PURE__ */ createVNode2("small", { children: t(
              "Receipt numbers, names, filenames, free text, and internal IDs are omitted.",
              "Se omiten números de recibo, nombres, archivos, texto libre e identificadores internos."
            ) }),
            /* @__PURE__ */ createVNode2(
              CopyButton,
              {
                value: shared,
                label: t("Copy timeline", "Copiar cronología"),
                copiedLabel: t("Copied", "Copiado"),
                text: t("Copy", "Copiar"),
                class: "primary share-copy"
              }
            )
          ] })
        ] })
      ] }),
      /* @__PURE__ */ createVNode2("p", { class: "timeline-help", children: hide2 ? t(
        "Privacy mode shows only change labels and check times.",
        "El modo privado solo muestra los tipos y las horas de los cambios."
      ) : filter === "offices" ? t(
        "Dates show when CaseLedger detected each office change. A change alone cannot confirm a physical transfer.",
        "Las fechas indican cuándo CaseLedger detectó cada cambio de oficina. Un cambio por sí solo no confirma un traslado físico."
      ) : filter === "events" ? t(
        "Events are sorted by the latest USCIS activity. A record can be added or updated after the event occurred.",
        "Los eventos se ordenan por la actividad más reciente de USCIS. El registro puede crearse o actualizarse después del evento."
      ) : t(
        "USCIS dates come from your records. “Observed” is when CaseLedger saw a change in this browser.",
        "Las fechas de USCIS provienen de sus registros. “Detectado” indica cuándo CaseLedger observó un cambio en este navegador."
      ) }),
      visible.length > 0 ? /* @__PURE__ */ createVNode2("ol", { class: "timeline", children: visible.map((item) => /* @__PURE__ */ createVNode2(Item, { item })) }, hide2 ? "private" : filter) : /* @__PURE__ */ createVNode2("div", { class: "timeline-empty", children: [
        /* @__PURE__ */ createVNode2(Icon, { name: "clock" }),
        hide2 || filter === "changes" ? t(
          "Changes appear after a later successful check.",
          "Los cambios aparecen tras otra consulta correcta."
        ) : filter === "offices" ? t("No office changes detected.", "No se han detectado cambios de oficina.") : t("No records available yet.", "Aún no hay registros disponibles.")
      ] })
    ] });
  }

  // src/ui/Case.tsx
  function Case({
    row,
    index,
    now,
    raw,
    pending,
    retry,
    edit,
    remove,
    archive,
    seen
  }) {
    const [tab, setTab] = useState(0);
    const { hide: hide2, t } = usePrefs();
    const tabs = [
      t("Overview", "Resumen"),
      t("Timeline", "Cronología"),
      t("Documents", "Documentos"),
      t("Source data", "Datos de origen")
    ];
    const errors = sources.filter((k) => row[k].error);
    const missing = errors.length > 0 && !row.detail.last && !row.status.last && !row.documents.last?.value.length;
    const count = unread(row);
    return /* @__PURE__ */ createVNode2(Fragment, { children: [
      /* @__PURE__ */ createVNode2("div", { class: "line spread", children: [
        /* @__PURE__ */ createVNode2("div", { class: "case-heading", children: [
          !hide2 && /* @__PURE__ */ createVNode2("div", { class: "line receipt-line", children: [
            row.nickname && form(row) && /* @__PURE__ */ createVNode2("span", { class: "form-code", children: form(row) }),
            /* @__PURE__ */ createVNode2(Receipt, { number: row.receipt, full: true, copyable: true })
          ] }),
          /* @__PURE__ */ createVNode2("h2", { children: /* @__PURE__ */ createVNode2(Label, { row, index }) }),
          !hide2 && /* @__PURE__ */ createVNode2("div", { class: "muted", children: row.detail.last?.value.formName })
        ] }),
        count > 0 && /* @__PURE__ */ createVNode2("button", { type: "button", onClick: seen, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "check" }),
          t("Mark seen", "Marcar visto"),
          " (",
          count,
          ")"
        ] })
      ] }),
      /* @__PURE__ */ createVNode2("div", { class: "line tools", children: [
        !row.archived && /* @__PURE__ */ createVNode2("button", { type: "button", class: "primary", disabled: pending, onClick: retry, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "refresh" }),
          pending ? t("Checking…", "Consultando…") : errors.length ? t("Retry", "Reintentar") : t("Refresh", "Actualizar")
        ] }),
        /* @__PURE__ */ createVNode2("button", { type: "button", onClick: edit, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "edit" }),
          t("Edit", "Editar")
        ] }),
        /* @__PURE__ */ createVNode2("button", { type: "button", onClick: archive, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "archive" }),
          row.archived ? t("Restore", "Restaurar") : t("Archive", "Archivar")
        ] }),
        /* @__PURE__ */ createVNode2("button", { type: "button", class: "danger", onClick: remove, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "trash" }),
          t("Remove", "Eliminar")
        ] })
      ] }),
      missing ? /* @__PURE__ */ createVNode2("section", { class: "failure", children: [
        /* @__PURE__ */ createVNode2("div", { role: "status", children: [
          /* @__PURE__ */ createVNode2("span", { class: "glyph", children: /* @__PURE__ */ createVNode2(Icon, { name: "action" }) }),
          /* @__PURE__ */ createVNode2("div", { children: [
            /* @__PURE__ */ createVNode2("h3", { children: t("Could not retrieve this case", "No se pudo obtener el caso") }),
            /* @__PURE__ */ createVNode2("p", { children: row.detail.error === "restricted" ? t(
              "This signed-in account does not have access to this receipt. Only add receipts from your own account, or remove this entry without affecting USCIS.",
              "Esta cuenta no tiene acceso a este recibo. Agregue solo recibos de su propia cuenta, o elimine esta entrada sin afectar a USCIS."
            ) : t(
              "Check the receipt number or try again later. You can remove this entry without affecting your USCIS case.",
              "Revise el número de recibo o inténtelo más tarde. Puede eliminar esta entrada sin afectar su caso de USCIS."
            ) })
          ] })
        ] }),
        /* @__PURE__ */ createVNode2("details", { children: [
          /* @__PURE__ */ createVNode2("summary", { children: t("Check details", "Detalles de la consulta") }),
          /* @__PURE__ */ createVNode2(Sources, { row })
        ] })
      ] }) : /* @__PURE__ */ createVNode2(Fragment, { children: [
        !!errors.length && /* @__PURE__ */ createVNode2("p", { role: "status", class: "callout", children: t(
          "Some information is unavailable. Saved values may be out of date.",
          "Faltan datos. Los valores guardados pueden estar desactualizados."
        ) }),
        /* @__PURE__ */ createVNode2(Freshness, { row })
      ] }),
      (!missing || row.journal.length > 0) && /* @__PURE__ */ createVNode2(Fragment, { children: [
        /* @__PURE__ */ createVNode2("nav", { class: "tabs", children: tabs.map(
          (name, i2) => i2 === 3 && hide2 ? null : /* @__PURE__ */ createVNode2(
            "button",
            {
              type: "button",
              "aria-label": name,
              "aria-pressed": tab === i2,
              onClick: () => setTab(i2),
              children: [
                name,
                i2 === 2 && row.documents.last && /* @__PURE__ */ createVNode2("span", { class: "count", children: row.documents.last.value.length })
              ]
            },
            name
          )
        ) }),
        tab === 0 && !missing && /* @__PURE__ */ createVNode2(Details, { row, now }),
        tab === 1 && /* @__PURE__ */ createVNode2(Timeline, { row, now }),
        tab === 2 && /* @__PURE__ */ createVNode2(Documents, { row }),
        tab === 3 && !hide2 && /* @__PURE__ */ createVNode2(Fragment, { children: [
          /* @__PURE__ */ createVNode2("p", { children: t(
            "Private responses from this tab’s latest check. Extra fields stay in memory only.",
            "Respuestas privadas de la última consulta en esta pestaña. Los campos adicionales solo se conservan en memoria."
          ) }),
          !raw && /* @__PURE__ */ createVNode2("p", { children: t("Refresh to view source data.", "Actualice para ver los datos de origen.") }),
          sources.map((k) => {
            const text2 = raw?.[k] ? JSON.stringify(raw[k], null, 2) : void 0;
            return text2 && /* @__PURE__ */ createVNode2("details", { class: "source-json", children: [
              /* @__PURE__ */ createVNode2("summary", { children: k }),
              /* @__PURE__ */ createVNode2("div", { class: "source-tools", children: /* @__PURE__ */ createVNode2(
                CopyButton,
                {
                  value: text2,
                  label: t("Copy JSON", "Copiar JSON"),
                  copiedLabel: t("Copied", "Copiado"),
                  text: t("Copy JSON", "Copiar JSON"),
                  class: "copy-json"
                }
              ) }),
              /* @__PURE__ */ createVNode2("pre", { children: text2 })
            ] }, k);
          })
        ] })
      ] })
    ] });
  }

  // src/ui/Chrome.tsx
  function Header({
    canRefresh,
    working,
    refreshAll,
    togglePrivacy,
    openSettings,
    close
  }) {
    const { t, hide: hide2 } = usePrefs();
    return /* @__PURE__ */ createVNode2("header", { children: [
      /* @__PURE__ */ createVNode2("div", { class: "brand", children: [
        /* @__PURE__ */ createVNode2("span", { class: "brandmark", children: /* @__PURE__ */ createVNode2(Icon, { name: "logo" }) }),
        "CaseLedger"
      ] }),
      /* @__PURE__ */ createVNode2("div", { class: "line", children: [
        canRefresh && /* @__PURE__ */ createVNode2(
          "button",
          {
            type: "button",
            class: "subtle",
            disabled: working,
            onClick: refreshAll,
            "aria-label": t("Refresh all", "Actualizar todo"),
            children: [
              /* @__PURE__ */ createVNode2(Icon, { name: "refresh" }),
              /* @__PURE__ */ createVNode2("span", { children: t("Refresh all", "Actualizar todo") })
            ]
          }
        ),
        /* @__PURE__ */ createVNode2(
          "button",
          {
            type: "button",
            class: "subtle",
            "aria-pressed": hide2,
            "aria-label": hide2 ? t("Show private details", "Mostrar datos privados") : t("Hide private details", "Ocultar datos privados"),
            title: hide2 ? t("Privacy mode on", "Modo privado activado") : t("Privacy mode", "Modo privado"),
            onClick: togglePrivacy,
            children: /* @__PURE__ */ createVNode2(Icon, { name: hide2 ? "eyeOff" : "eye" })
          }
        ),
        /* @__PURE__ */ createVNode2(
          "button",
          {
            type: "button",
            class: "subtle",
            "aria-label": t("Settings", "Preferencias"),
            onClick: openSettings,
            children: /* @__PURE__ */ createVNode2(Icon, { name: "settings" })
          }
        ),
        /* @__PURE__ */ createVNode2("button", { type: "button", class: "subtle", "aria-label": t("Close", "Cerrar"), onClick: close, children: /* @__PURE__ */ createVNode2(Icon, { name: "close" }) })
      ] })
    ] });
  }
  function Sidebar({
    all,
    rows,
    groups,
    group,
    archived,
    page,
    active,
    pending,
    add,
    showAll,
    showArchived,
    setGroup,
    select
  }) {
    const { t, hide: hide2 } = usePrefs();
    return /* @__PURE__ */ createVNode2("aside", { children: [
      /* @__PURE__ */ createVNode2("button", { type: "button", class: "primary", onClick: add, children: [
        /* @__PURE__ */ createVNode2(Icon, { name: "add" }),
        t("Add case", "Agregar caso")
      ] }),
      /* @__PURE__ */ createVNode2("div", { class: "rail-nav", children: [
        /* @__PURE__ */ createVNode2(
          "button",
          {
            type: "button",
            class: "subtle",
            "aria-pressed": !archived && page === "home",
            onClick: showAll,
            children: [
              /* @__PURE__ */ createVNode2(Icon, { name: "grid" }),
              t("All cases", "Todos")
            ]
          }
        ),
        /* @__PURE__ */ createVNode2("button", { type: "button", class: "subtle", "aria-pressed": archived, onClick: showArchived, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "archive" }),
          t("Archive", "Archivo")
        ] })
      ] }),
      !hide2 && groups.length > 0 && /* @__PURE__ */ createVNode2("span", { class: "select-wrap", children: [
        /* @__PURE__ */ createVNode2(
          "select",
          {
            "aria-label": t("Filter group", "Filtrar grupo"),
            value: group,
            onChange: (e) => setGroup(e.currentTarget.value),
            children: [
              /* @__PURE__ */ createVNode2("option", { value: "", children: t("All groups", "Todos los grupos") }),
              groups.map((g) => /* @__PURE__ */ createVNode2("option", { value: g, children: g }, g))
            ]
          }
        ),
        /* @__PURE__ */ createVNode2(Icon, { name: "chevronDown" })
      ] }),
      /* @__PURE__ */ createVNode2("div", { class: "case-list", children: [
        rows.length > 0 && /* @__PURE__ */ createVNode2("div", { class: "rail-label", children: [
          t("Receipts", "Recibos"),
          " ",
          /* @__PURE__ */ createVNode2("span", { children: rows.length })
        ] }),
        rows.map((r) => /* @__PURE__ */ createVNode2(
          "button",
          {
            type: "button",
            class: "case-link",
            "aria-pressed": active === r.id && page === "case",
            onClick: () => select(r.id),
            children: [
              /* @__PURE__ */ createVNode2(
                "span",
                {
                  class: `rail-dot ${pending(r.id) ? "pending" : sources.some((k) => r[k].error) ? "failed" : r.archived ? "archived" : ""}`
                }
              ),
              /* @__PURE__ */ createVNode2("span", { class: "rail-name", children: [
                /* @__PURE__ */ createVNode2(Label, { row: r, index: all.indexOf(r) + 1 }),
                !hide2 && /* @__PURE__ */ createVNode2("small", { children: /* @__PURE__ */ createVNode2(Receipt, { number: r.receipt }) }),
                pending(r.id) ? /* @__PURE__ */ createVNode2("small", { children: t("Checking…", "Consultando…") }) : sources.some((k) => r[k].error) && /* @__PURE__ */ createVNode2("small", { class: "fail", children: t("Check failed", "Error de consulta") })
              ] }),
              unread(r) > 0 && /* @__PURE__ */ createVNode2("span", { class: "badge", children: unread(r) })
            ]
          },
          r.id
        ))
      ] })
    ] });
  }
  function Footer() {
    const { t } = usePrefs();
    return /* @__PURE__ */ createVNode2("footer", { children: [
      /* @__PURE__ */ createVNode2("span", { children: t("Unofficial · Check your USCIS notices", "No oficial · Revise los avisos de USCIS") }),
      /* @__PURE__ */ createVNode2("span", { class: "footer-meta", children: [
        /* @__PURE__ */ createVNode2("span", { class: "footer-status", children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "shield" }),
          t("This browser only", "Solo este navegador"),
          " · v",
          "2.0.9"
        ] }),
        /* @__PURE__ */ createVNode2(
          "a",
          {
            class: "footer-link",
            href: "https://github.com/yicheny0580/caseledger-uscis",
            target: "_blank",
            rel: "noopener noreferrer",
            referrerPolicy: "no-referrer",
            "aria-label": t("GitHub repository", "Repositorio en GitHub"),
            title: t("Source on GitHub", "Código fuente en GitHub"),
            children: [
              /* @__PURE__ */ createVNode2(Icon, { name: "github" }),
              /* @__PURE__ */ createVNode2("span", { children: "GitHub" })
            ]
          }
        )
      ] })
    ] });
  }

  // src/ui/Editor.tsx
  function Editor({
    row,
    available,
    save,
    back
  }) {
    const { t, hide: hide2, autoAdd } = usePrefs();
    const [number3, setNumber] = useState(row?.receipt ?? "");
    const [nickname, setNickname] = useState(row?.nickname ?? "");
    const [group, setGroup] = useState(row?.group ?? "");
    const [inquiry, setInquiry] = useState(row?.inquiry ?? "");
    const [error2, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const receipt = receiptNumber(number3);
    async function submit() {
      if (!receipt)
        return setError(
          t(
            "Use three letters followed by ten digits or an asterisk and nine digits.",
            "Use tres letras seguidas de diez dígitos o un asterisco y nueve dígitos."
          )
        );
      setSaving(true);
      try {
        await save({ receipt, nickname: nickname.trim(), group: group.trim(), inquiry });
      } catch (error3) {
        setError(
          error3 instanceof Error && error3.name === "ConstraintError" ? t(
            "This receipt is already saved. Check archived cases too.",
            "Ya existe este recibo. Revise también los casos archivados."
          ) : t(
            "Could not save. Check available site storage.",
            "No se pudo guardar. Revise el almacenamiento del sitio."
          )
        );
        setSaving(false);
      }
    }
    const replacing = !!row && !!receipt && row.receipt !== receipt;
    const privateEdit = hide2 && !!row;
    const hasDetails = !!row && !!(row.inquiry || !hide2 && (row.nickname || row.group));
    return /* @__PURE__ */ createVNode2(
      "form",
      {
        class: "flow editor",
        autoComplete: "off",
        onSubmit: (e) => {
          e.preventDefault();
          void submit();
        },
        children: [
          /* @__PURE__ */ createVNode2("div", { children: [
            /* @__PURE__ */ createVNode2("h2", { children: row ? t("Edit case", "Editar caso") : t("Add a case", "Agregar caso") }),
            !row && autoAdd && /* @__PURE__ */ createVNode2("p", { children: t(
              "CaseLedger adds cases from myUSCIS automatically. Use this form if a case is missing.",
              "CaseLedger agrega sus casos de myUSCIS automáticamente. Use este formulario si falta un caso."
            ) })
          ] }),
          privateEdit ? /* @__PURE__ */ createVNode2("p", { children: t(
            "Turn off privacy mode to edit identifiers.",
            "Desactive el modo privado para editar identificadores."
          ) }) : /* @__PURE__ */ createVNode2(Fragment, { children: [
            !row && !hide2 && available.length > 0 && /* @__PURE__ */ createVNode2("div", { children: [
              /* @__PURE__ */ createVNode2("h4", { children: autoAdd ? t("Add back a removed case", "Volver a agregar un caso eliminado") : t("Found on this account page", "En esta página de la cuenta") }),
              /* @__PURE__ */ createVNode2("div", { class: "line", children: available.map((r) => /* @__PURE__ */ createVNode2(
                "button",
                {
                  type: "button",
                  "aria-label": r,
                  "aria-pressed": receipt === r,
                  onClick: () => setNumber(r),
                  children: /* @__PURE__ */ createVNode2(Receipt, { number: r })
                },
                r
              )) })
            ] }),
            /* @__PURE__ */ createVNode2("div", { children: [
              /* @__PURE__ */ createVNode2("label", { for: "case-receipt", children: t("Receipt number", "Número de recibo") }),
              /* @__PURE__ */ createVNode2("div", { class: "receipt-edit", children: [
                /* @__PURE__ */ createVNode2(
                  "input",
                  {
                    id: "case-receipt",
                    required: true,
                    "aria-describedby": "receipt-help",
                    spellcheck: false,
                    value: number3,
                    onInput: (e) => setNumber(e.currentTarget.value),
                    maxLength: 24
                  }
                ),
                receipt && !hide2 && /* @__PURE__ */ createVNode2(OfficeBadge, { number: receipt })
              ] }),
              /* @__PURE__ */ createVNode2("small", { id: "receipt-help", children: t(
                "Only enter receipts belonging to your own signed-in account. Do not look up other people’s cases. Some paper cases are unavailable online.",
                "Ingrese únicamente recibos que pertenezcan a su propia cuenta iniciada. No consulte casos de otras personas. Algunos casos en papel no están disponibles en línea."
              ) })
            ] })
          ] }),
          /* @__PURE__ */ createVNode2("details", { class: "personal", open: hasDetails, children: [
            /* @__PURE__ */ createVNode2("summary", { children: [
              /* @__PURE__ */ createVNode2(Icon, { name: privateEdit ? "calendar" : "settings" }),
              /* @__PURE__ */ createVNode2("span", { children: privateEdit ? t("Inquiry reminder", "Recordatorio de consulta") : t("Labels & reminder", "Etiquetas y recordatorio") }),
              /* @__PURE__ */ createVNode2("small", { children: t("Optional", "Opcional") }),
              /* @__PURE__ */ createVNode2(Icon, { name: "chevron" })
            ] }),
            /* @__PURE__ */ createVNode2("div", { class: "personal-fields", children: [
              !privateEdit && /* @__PURE__ */ createVNode2(Fragment, { children: [
                /* @__PURE__ */ createVNode2("div", { children: [
                  /* @__PURE__ */ createVNode2("label", { children: [
                    t("Nickname", "Alias"),
                    /* @__PURE__ */ createVNode2(
                      "input",
                      {
                        value: nickname,
                        "aria-describedby": "nickname-help",
                        placeholder: t("Work permit", "Permiso de trabajo"),
                        onInput: (e) => setNickname(e.currentTarget.value),
                        maxLength: 60
                      }
                    )
                  ] }),
                  /* @__PURE__ */ createVNode2("small", { id: "nickname-help", children: t(
                    "Replaces the form number in your list.",
                    "Sustituye el número de formulario en la lista."
                  ) })
                ] }),
                /* @__PURE__ */ createVNode2("div", { children: [
                  /* @__PURE__ */ createVNode2("label", { children: [
                    t("Group", "Grupo"),
                    /* @__PURE__ */ createVNode2(
                      "input",
                      {
                        value: group,
                        "aria-describedby": "group-help",
                        placeholder: t("Family", "Familia"),
                        onInput: (e) => setGroup(e.currentTarget.value),
                        maxLength: 48
                      }
                    )
                  ] }),
                  /* @__PURE__ */ createVNode2("small", { id: "group-help", children: t(
                    "Use the same group to filter related cases.",
                    "Use el mismo grupo para filtrar casos relacionados."
                  ) })
                ] })
              ] }),
              /* @__PURE__ */ createVNode2("div", { class: "reminder", children: [
                /* @__PURE__ */ createVNode2("label", { children: [
                  t("Inquiry reminder", "Recordatorio de consulta"),
                  /* @__PURE__ */ createVNode2(
                    "input",
                    {
                      type: "date",
                      "aria-describedby": "inquiry-help",
                      value: inquiry,
                      onInput: (e) => setInquiry(e.currentTarget.value)
                    }
                  )
                ] }),
                /* @__PURE__ */ createVNode2("small", { id: "inquiry-help", children: t(
                  "The Action center reminds you to check this case. CaseLedger never sends an inquiry.",
                  "El Centro de acción le recuerda que revise el caso. CaseLedger nunca envía una consulta."
                ) })
              ] })
            ] })
          ] }),
          replacing && /* @__PURE__ */ createVNode2("label", { class: "callout", children: [
            /* @__PURE__ */ createVNode2("input", { type: "checkbox", required: true }),
            t(
              "Replace the original receipt and delete its saved history from CaseLedger.",
              "Sustituir el recibo original y eliminar su historial en CaseLedger."
            )
          ] }),
          error2 && /* @__PURE__ */ createVNode2("p", { role: "alert", class: "callout", children: error2 }),
          /* @__PURE__ */ createVNode2("div", { class: "line", children: [
            /* @__PURE__ */ createVNode2("button", { class: "primary", type: "submit", disabled: saving, children: row ? t("Save changes", "Guardar cambios") : t("Save case", "Guardar caso") }),
            /* @__PURE__ */ createVNode2("button", { type: "button", onClick: back, children: t("Cancel", "Cancelar") })
          ] })
        ]
      }
    );
  }

  // src/ui/Overview.tsx
  function Overview({
    rows,
    all,
    select,
    add,
    available,
    pending,
    markAllSeen,
    now,
    archived
  }) {
    const { t, lang, hide: hide2, autoAdd } = usePrefs();
    const [filter, setFilter] = useState("all");
    const alerts = archived ? [] : rows.flatMap((row) => actions(row, now).map((a) => ({ ...a, row })));
    const priority = (item) => item.kind === "action" ? 0 : parseDate(item.date)?.date.getTime() ?? Number.MAX_SAFE_INTEGER;
    alerts.sort((a, b) => priority(a) - priority(b));
    const labels = {
      action: t("Action required", "Requiere acción"),
      appointment: t("Appointment", "Cita"),
      evidence: t("Review evidence request", "Revise la solicitud de evidencia"),
      inquiry: t("Review inquiry date", "Revisar fecha de consulta")
    };
    const changed = rows.filter((r) => unread(r) > 0);
    const unreadTotal = changed.reduce((n, r) => n + unread(r), 0);
    const errors = rows.filter((row) => sources.some((k) => row[k].error));
    const checking = rows.some((row) => pending(row.id));
    const filters = [
      { key: "all", label: t("All", "Todos"), rows },
      { key: "unread", label: t("Unread", "Sin leer"), rows: changed },
      { key: "failed", label: t("Check failed", "Error de consulta"), rows: errors }
    ];
    const selected = filters.find((f) => f.key === filter && f.rows.length) ?? filters[0];
    if (!rows.length)
      return /* @__PURE__ */ createVNode2("div", { class: "empty", children: [
        /* @__PURE__ */ createVNode2("span", { class: "empty-icon", children: /* @__PURE__ */ createVNode2(Icon, { name: "inbox" }) }),
        /* @__PURE__ */ createVNode2("h2", { children: archived ? t("No archived cases", "Sin casos archivados") : t("Your case list is empty", "No hay casos activos") }),
        !archived && /* @__PURE__ */ createVNode2(Fragment, { children: [
          /* @__PURE__ */ createVNode2("p", { children: autoAdd ? available && !hide2 ? t(
            "Use Add case to bring back a removed case or enter a new receipt.",
            "Use Agregar caso para recuperar un caso eliminado o escribir un recibo nuevo."
          ) : t(
            "CaseLedger adds cases as they appear on your myUSCIS page. You can also enter a receipt.",
            "CaseLedger agrega los casos cuando aparecen en myUSCIS. También puede escribir un recibo."
          ) : t(
            "Add a receipt or turn on auto-add in Settings.",
            "Agregue un recibo o active la opción de agregar casos automáticamente en Preferencias."
          ) }),
          /* @__PURE__ */ createVNode2("button", { type: "button", class: "primary", onClick: add, children: [
            /* @__PURE__ */ createVNode2(Icon, { name: "add" }),
            t("Add a case", "Agregar caso")
          ] })
        ] })
      ] });
    return /* @__PURE__ */ createVNode2(Fragment, { children: [
      /* @__PURE__ */ createVNode2("div", { class: "line spread page-heading", children: [
        /* @__PURE__ */ createVNode2("h2", { children: archived ? t("Archive", "Archivo") : t("Action center", "Centro de acción") }),
        /* @__PURE__ */ createVNode2("span", { class: "today", children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "calendar" }),
          now.toLocaleDateString(lang, { weekday: "short", month: "short", day: "numeric" })
        ] })
      ] }),
      !archived && /* @__PURE__ */ createVNode2(Fragment, { children: [
        checking && /* @__PURE__ */ createVNode2("div", { class: "clear", role: "status", children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "refresh" }),
          t("Checking cases with USCIS…", "Consultando casos con USCIS…")
        ] }),
        alerts.length > 0 ? /* @__PURE__ */ createVNode2("div", { class: "agenda", children: alerts.map((a) => {
          const date2 = parseDate(a.date);
          const code = form(a.row);
          return /* @__PURE__ */ createVNode2(
            "button",
            {
              type: "button",
              class: `alertrow ${a.kind}`,
              onClick: () => select(a.row.id),
              children: [
                /* @__PURE__ */ createVNode2("span", { class: "glyph", children: /* @__PURE__ */ createVNode2(
                  Icon,
                  {
                    name: a.kind === "appointment" ? "calendar" : a.kind === "evidence" ? "report" : a.kind === "action" ? "action" : "clock"
                  }
                ) }),
                /* @__PURE__ */ createVNode2("span", { class: "alert-title", children: [
                  /* @__PURE__ */ createVNode2("strong", { children: labels[a.kind] }),
                  /* @__PURE__ */ createVNode2("small", { children: [
                    !hide2 && code && a.row.nickname && /* @__PURE__ */ createVNode2(Fragment, { children: [
                      code,
                      " · "
                    ] }),
                    /* @__PURE__ */ createVNode2(Label, { row: a.row, index: all.indexOf(a.row) + 1 }),
                    !hide2 && (a.row.nickname ? /* @__PURE__ */ createVNode2(Fragment, { children: [
                      " ",
                      /* @__PURE__ */ createVNode2(OfficeBadge, { number: a.row.receipt })
                    ] }) : /* @__PURE__ */ createVNode2(Fragment, { children: [
                      " ",
                      "· ",
                      /* @__PURE__ */ createVNode2(Receipt, { number: a.row.receipt })
                    ] })),
                    a.stale && t(" · Saved data", " · Datos guardados")
                  ] })
                ] }),
                date2 && /* @__PURE__ */ createVNode2("span", { class: "alert-date", children: [
                  /* @__PURE__ */ createVNode2("strong", { children: when(a.date, lang) }),
                  /* @__PURE__ */ createVNode2("small", { children: a.kind === "appointment" ? date2.timed ? date2.date.toLocaleTimeString(lang, { timeStyle: "short" }) : t("Time not supplied", "Hora no indicada") : a.kind === "evidence" ? t("Reported deadline", "Fecha indicada") : t("Inquiry date", "Fecha de consulta") })
                ] }),
                /* @__PURE__ */ createVNode2(Icon, { name: "chevron" })
              ]
            }
          );
        }) }) : !checking && !errors.length && /* @__PURE__ */ createVNode2("div", { class: "clear", children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "check" }),
          t(
            "No reminders in the saved data. Check official notices for instructions.",
            "Sin recordatorios en los datos guardados. Consulte los avisos oficiales."
          )
        ] }),
        !!errors.length && /* @__PURE__ */ createVNode2("p", { class: "callout", children: t(
          "Some checks failed. Open a case to retry or review saved data.",
          "Algunas consultas fallaron. Abra un caso para reintentar o revisar los datos."
        ) })
      ] }),
      /* @__PURE__ */ createVNode2("section", { class: "overview", children: [
        /* @__PURE__ */ createVNode2("div", { class: "line spread", children: [
          /* @__PURE__ */ createVNode2("h3", { children: [
            t("Case overview", "Resumen de casos"),
            " ",
            /* @__PURE__ */ createVNode2("span", { class: "count", children: rows.length })
          ] }),
          !!(changed.length || errors.length) && /* @__PURE__ */ createVNode2("div", { class: "line overview-tools", children: [
            !archived && unreadTotal > 0 && /* @__PURE__ */ createVNode2("button", { type: "button", class: "subtle mark-all", onClick: markAllSeen, children: [
              /* @__PURE__ */ createVNode2(Icon, { name: "check" }),
              t("Mark all seen", "Marcar todo visto")
            ] }),
            /* @__PURE__ */ createVNode2("div", { class: "filters", children: filters.filter((f) => f.rows.length).map((f) => /* @__PURE__ */ createVNode2(
              "button",
              {
                type: "button",
                "aria-pressed": f === selected,
                onClick: () => setFilter(f.key),
                children: [
                  f.label,
                  " ",
                  f.key !== "all" && f.rows.length
                ]
              },
              f.key
            )) })
          ] })
        ] }),
        /* @__PURE__ */ createVNode2("div", { class: "records", children: [...selected.rows].sort((a, b) => unread(b) - unread(a)).map((row) => {
          const status2 = row.status.last?.value;
          const failed2 = errors.includes(row);
          const title = lang === "es" && status2?.statusTitleSpanish || status2?.statusTitle || status2?.statusTitleSpanish;
          return /* @__PURE__ */ createVNode2(
            "button",
            {
              type: "button",
              class: "overviewrow",
              onClick: () => select(row.id),
              children: [
                /* @__PURE__ */ createVNode2("span", { class: "row-title", children: [
                  /* @__PURE__ */ createVNode2("strong", { children: /* @__PURE__ */ createVNode2(Label, { row, index: all.indexOf(row) + 1 }) }),
                  !hide2 && /* @__PURE__ */ createVNode2("small", { children: [
                    row.group && `${row.group} · `,
                    /* @__PURE__ */ createVNode2(Receipt, { number: row.receipt, full: true })
                  ] })
                ] }),
                /* @__PURE__ */ createVNode2("span", { class: "row-status", children: [
                  !row.status.attemptedAt && pending(row.id) && t("Checking…", "Consultando…") || !hide2 && title || (row.detail.last?.value.closed === true ? t("Closed", "Cerrado") : t("View case", "Ver caso")),
                  failed2 ? /* @__PURE__ */ createVNode2("small", { class: "fail", children: t("Incomplete check", "Consulta incompleta") }) : status2?.currentActionCodeDate && /* @__PURE__ */ createVNode2("small", { children: when(status2.currentActionCodeDate, lang) })
                ] }),
                unread(row) > 0 && /* @__PURE__ */ createVNode2("span", { class: "badge", children: unread(row) }),
                /* @__PURE__ */ createVNode2(Icon, { name: "chevron" })
              ]
            },
            row.id
          );
        }) })
      ] })
    ] });
  }

  // src/ui/Settings.tsx
  function Switch({
    children,
    checked,
    describedBy,
    onChange
  }) {
    return /* @__PURE__ */ createVNode2("label", { children: [
      children,
      /* @__PURE__ */ createVNode2(
        "input",
        {
          type: "checkbox",
          role: "switch",
          checked,
          "aria-checked": checked,
          "aria-describedby": describedBy,
          onChange: (event2) => onChange(event2.currentTarget.checked)
        }
      )
    ] });
  }
  function Settings({
    update,
    erase
  }) {
    const { t, ...p } = usePrefs();
    const [denied, setDenied] = useState(false);
    async function notify() {
      if (p.notify) return update({ ...p, notify: false });
      try {
        if ("Notification" in window && await Notification.requestPermission() === "granted") {
          setDenied(false);
          update({ ...p, notify: true });
          return;
        }
      } catch {
      }
      setDenied(true);
    }
    return /* @__PURE__ */ createVNode2("div", { class: "flow preferences", children: [
      /* @__PURE__ */ createVNode2("h2", { children: t("Settings", "Preferencias") }),
      /* @__PURE__ */ createVNode2("div", { class: "settings-group", children: [
        /* @__PURE__ */ createVNode2("label", { children: [
          t("Language", "Idioma"),
          /* @__PURE__ */ createVNode2("span", { class: "select-wrap", children: [
            /* @__PURE__ */ createVNode2(
              "select",
              {
                value: p.lang,
                onChange: (e) => update({ ...p, lang: e.currentTarget.value === "es" ? "es" : "en" }),
                children: [
                  /* @__PURE__ */ createVNode2("option", { value: "en", children: "English" }),
                  /* @__PURE__ */ createVNode2("option", { value: "es", children: "Español" })
                ]
              }
            ),
            /* @__PURE__ */ createVNode2(Icon, { name: "chevronDown" })
          ] })
        ] }),
        /* @__PURE__ */ createVNode2("label", { children: [
          t("Appearance", "Apariencia"),
          /* @__PURE__ */ createVNode2("span", { class: "select-wrap", children: [
            /* @__PURE__ */ createVNode2(
              "select",
              {
                value: p.theme,
                onChange: (e) => update({ ...p, theme: e.currentTarget.value }),
                children: [
                  /* @__PURE__ */ createVNode2("option", { value: "auto", children: t("Match system", "Sistema") }),
                  /* @__PURE__ */ createVNode2("option", { value: "light", children: t("Light", "Claro") }),
                  /* @__PURE__ */ createVNode2("option", { value: "dark", children: t("Dark", "Oscuro") })
                ]
              }
            ),
            /* @__PURE__ */ createVNode2(Icon, { name: "chevronDown" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ createVNode2("div", { class: "settings-group", children: [
        /* @__PURE__ */ createVNode2("div", { children: [
          /* @__PURE__ */ createVNode2(
            Switch,
            {
              checked: p.hide,
              describedBy: "privacy-help",
              onChange: (hide2) => update({ ...p, hide: hide2 }),
              children: t("Privacy mode", "Modo privado")
            }
          ),
          /* @__PURE__ */ createVNode2("small", { id: "privacy-help", children: t(
            "Hide identifiers, office badges and free text in CaseLedger.",
            "Oculta los identificadores, las oficinas y el texto libre en CaseLedger."
          ) })
        ] }),
        /* @__PURE__ */ createVNode2("div", { children: [
          /* @__PURE__ */ createVNode2(
            Switch,
            {
              checked: p.autoAdd,
              describedBy: "auto-add-help",
              onChange: (autoAdd) => update({ ...p, autoAdd }),
              children: t("Auto-add cases from myUSCIS", "Agregar casos de myUSCIS automáticamente")
            }
          ),
          /* @__PURE__ */ createVNode2("small", { id: "auto-add-help", "aria-live": "polite", children: p.autoAdd ? t(
            "Save and check each new case as it appears. Removed cases stay out until you add them back.",
            "Guarde y consulte cada caso nuevo cuando aparezca. Los casos eliminados solo volverán si los agrega manualmente."
          ) : t(
            "Auto-add is off. Use Add case to save a new receipt.",
            "La opción automática está desactivada. Use Agregar caso para guardar un recibo nuevo."
          ) })
        ] }),
        /* @__PURE__ */ createVNode2("label", { children: [
          t("Repeat checks while this page is visible", "Repetir consultas con la página visible"),
          /* @__PURE__ */ createVNode2("span", { class: "select-wrap", children: [
            /* @__PURE__ */ createVNode2(
              "select",
              {
                value: p.interval,
                onChange: (e) => update({ ...p, interval: Number(e.currentTarget.value) }),
                children: [
                  /* @__PURE__ */ createVNode2("option", { value: "0", children: t("Manual", "Manual") }),
                  [15, 30, 60].map((n) => /* @__PURE__ */ createVNode2("option", { value: n, children: [
                    n,
                    " min"
                  ] }, n))
                ]
              }
            ),
            /* @__PURE__ */ createVNode2(Icon, { name: "chevronDown" })
          ] })
        ] }),
        /* @__PURE__ */ createVNode2(Switch, { checked: p.notify, onChange: notify, children: t(
          "Desktop notification when records change",
          "Notificación de escritorio cuando haya cambios"
        ) })
      ] }),
      denied && /* @__PURE__ */ createVNode2("p", { role: "alert", children: t(
        "Notifications are unavailable or blocked.",
        "Las notificaciones no están disponibles o están bloqueadas."
      ) }),
      /* @__PURE__ */ createVNode2("div", { class: "settings-data", children: [
        /* @__PURE__ */ createVNode2("p", { children: t(
          "Anyone signed in to USCIS with this browser profile can see your saved cases. Use a separate browser profile for each account.",
          "Cualquier persona que inicie sesión en USCIS con este perfil puede ver los casos guardados. Use un perfil de navegador por cuenta."
        ) }),
        /* @__PURE__ */ createVNode2("button", { type: "button", class: "danger", onClick: erase, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "trash" }),
          t("Erase everything", "Borrar todo")
        ] })
      ] }),
      /* @__PURE__ */ createVNode2("div", { class: "settings-footer", children: [
        /* @__PURE__ */ createVNode2("small", { children: [
          "CaseLedger v",
          "2.0.9",
          " ·",
          " ",
          t(
            "Unofficial. Verify details with USCIS.",
            "No oficial. Verifique los datos con USCIS."
          )
        ] }),
        /* @__PURE__ */ createVNode2("div", { class: "line", children: [
          /* @__PURE__ */ createVNode2(
            "a",
            {
              class: "footer-link",
              href: "https://github.com/yicheny0580/caseledger-uscis",
              target: "_blank",
              rel: "noopener noreferrer",
              referrerPolicy: "no-referrer",
              children: [
                /* @__PURE__ */ createVNode2(Icon, { name: "github" }),
                "GitHub"
              ]
            }
          ),
          /* @__PURE__ */ createVNode2(
            "a",
            {
              class: "footer-link",
              href: `${"https://github.com/yicheny0580/caseledger-uscis"}/issues`,
              target: "_blank",
              rel: "noopener noreferrer",
              referrerPolicy: "no-referrer",
              children: [
                t("Report an issue", "Reportar un problema"),
                /* @__PURE__ */ createVNode2(Icon, { name: "external" })
              ]
            }
          )
        ] })
      ] })
    ] });
  }
  function Confirm({
    erase,
    confirm,
    back
  }) {
    const { t } = usePrefs();
    const title = erase ? t("Erase everything", "Borrar todo") : t("Remove case", "Eliminar caso");
    return /* @__PURE__ */ createVNode2("div", { class: "flow", children: [
      /* @__PURE__ */ createVNode2("h2", { children: [
        title,
        "?"
      ] }),
      /* @__PURE__ */ createVNode2("p", { children: erase ? t(
        "Delete all CaseLedger cases, history and preferences in this browser? Auto-add will stay off until you turn it back on in Settings.",
        "¿Eliminar todos los casos, el historial y las preferencias de CaseLedger de este navegador? La opción de agregar casos automáticamente quedará desactivada hasta que la active en Preferencias."
      ) : t(
        "Delete this case and its history from CaseLedger? It will stay removed until you add it back. Nothing at USCIS changes.",
        "¿Eliminar este caso y su historial de CaseLedger? Solo volverá si lo agrega manualmente. No se modifica nada en USCIS."
      ) }),
      /* @__PURE__ */ createVNode2("div", { class: "line", children: [
        /* @__PURE__ */ createVNode2("button", { type: "button", onClick: back, children: [
          /* @__PURE__ */ createVNode2(Icon, { name: "back" }),
          t("Cancel", "Cancelar")
        ] }),
        /* @__PURE__ */ createVNode2("button", { type: "button", class: "danger", onClick: confirm, children: title })
      ] })
    ] });
  }

  // src/ui/App.tsx
  function lockPageScroll() {
    const root = document.scrollingElement ?? document.documentElement;
    const gutter = document.documentElement.clientWidth < window.innerWidth ? "scrollbar-gutter: stable !important;" : "";
    const style = document.createElement("style");
    style.textContent = `${root === document.body ? "body" : ":root"} {
    overflow: hidden !important;
    overscroll-behavior: none !important;
    ${gutter}
  }`;
    document.head.append(style);
    return () => style.remove();
  }
  function useTheme(preference) {
    const [system] = useState(() => window.matchMedia("(prefers-color-scheme: dark)"));
    const [dark, setDark] = useState(system.matches);
    useEffect(() => {
      const change = () => setDark(system.matches);
      system.addEventListener("change", change);
      change();
      return () => system.removeEventListener("change", change);
    }, [system]);
    return preference === "auto" ? dark ? "dark" : "light" : preference;
  }
  function App({ found, signOut }) {
    const [open2, setOpen] = useState(false);
    const [route, navigate] = useState({ page: "home", archived: false, group: "" });
    const { page, active, archived, group } = route;
    const [problem, setProblem] = useState();
    const [discovery, setDiscovery] = useState([]);
    const [storedPrefs, setPrefs] = useState();
    const prefs = storedPrefs ?? defaults;
    const theme = useTheme(prefs.theme);
    const [all, setRows] = useState([]);
    const [now, setNow] = useState(() => /* @__PURE__ */ new Date());
    const [, redraw] = useState(0);
    const dialog = useRef(null);
    const main = useRef(null);
    const t = language(prefs.lang);
    const latest = useRef({ prefs, all });
    latest.current = { prefs, all };
    const [db] = useState(() => new Store());
    const [badges] = useState(() => new AccountBadges());
    const [life] = useState(() => new AbortController());
    const [queue] = useState(
      () => new Refresh(db, {
        update: () => redraw((i2) => i2 + 1),
        signOut,
        busy: () => setProblem("busy"),
        error: () => setProblem("storage"),
        changed: () => {
          const { prefs: p } = latest.current;
          if (!p.notify || !("Notification" in window) || Notification.permission !== "granted")
            return;
          try {
            new Notification("CaseLedger", {
              body: language(p.lang)("A saved case changed.", "Cambió un caso guardado."),
              tag: "caseledger"
            });
          } catch {
          }
        }
      })
    );
    useLayoutEffect(() => {
      const subscription = liveQuery(() => db.snapshot()).subscribe({
        next: ({ prefs: prefs2, rows: rows2 }) => {
          for (const previous of latest.current.all) {
            if (!rows2.some((x) => x.id === previous.id && !x.archived)) queue.cancel(previous.id);
          }
          setPrefs(prefs2);
          setRows(rows2);
        },
        error: () => setProblem("storage")
      });
      return () => {
        life.abort();
        subscription.unsubscribe();
        queue.stop();
        badges.clear();
        db.close();
      };
    }, [db, queue, life, badges]);
    useLayoutEffect(() => {
      badges.update(prefs.hide ? [] : all, prefs.lang, theme);
    }, [all, badges, prefs.hide, prefs.lang, theme]);
    const autoAdd = storedPrefs?.autoAdd;
    const suggest = !autoAdd && open2 && page === "add" && !prefs.hide;
    const watch = autoAdd || suggest || !prefs.hide && all.length > 0;
    useLayoutEffect(() => {
      if (!watch) {
        badges.clear();
        return;
      }
      return watchReceipts(
        found,
        (receipts) => {
          if (!autoAdd && !suggest) return;
          setDiscovery(receipts);
          if (!autoAdd || !receipts.length) return;
          void db.addDiscovered(receipts, life.signal).then(
            (ids) => {
              if (life.signal.aborted) return;
              for (const id2 of ids) void queue.run(id2);
            },
            () => {
              if (!life.signal.aborted) setProblem("storage");
            }
          );
        },
        badges.scan
      );
    }, [autoAdd, suggest, watch, badges, db, found, life, queue]);
    useEffect(() => {
      function toggle(e) {
        const target = e.composedPath()[0];
        if (!e.altKey || e.ctrlKey || e.metaKey || e.code !== "KeyU" || target instanceof HTMLElement && (target.matches("input,textarea,select") || target.isContentEditable))
          return;
        e.preventDefault();
        setOpen((v) => !v);
      }
      document.addEventListener("keydown", toggle);
      return () => document.removeEventListener("keydown", toggle);
    }, []);
    function refreshAll() {
      for (const row2 of latest.current.all) if (!row2.archived) void queue.run(row2.id);
    }
    useEffect(() => {
      const minutes = prefs.interval;
      if (![15, 30, 60].includes(minutes)) return;
      const timer = setInterval(() => {
        if (document.visibilityState !== "visible") return;
        for (const row2 of latest.current.all) {
          if (!row2.archived && row2.detail.error !== "restricted") void queue.run(row2.id);
        }
      }, minutes * 6e4);
      return () => clearInterval(timer);
    }, [prefs.interval, queue]);
    useLayoutEffect(() => {
      if (!open2) return dialog.current?.close();
      setNow(/* @__PURE__ */ new Date());
      dialog.current?.showModal();
      return lockPageScroll();
    }, [open2]);
    useEffect(() => {
      if (!open2) return;
      const timer = setInterval(() => setNow(/* @__PURE__ */ new Date()), 6e4);
      return () => clearInterval(timer);
    }, [open2]);
    useLayoutEffect(() => {
      if (!open2) return;
      main.current?.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }, [open2, page, active]);
    function write(p) {
      return p.catch(() => setProblem("storage"));
    }
    const overview = { page: "home", archived, group };
    function setPage(page2) {
      navigate({ ...route, page: page2 });
    }
    function select(id2) {
      navigate({ ...route, page: "case", active: id2 });
    }
    function navigateAfterWrite(next) {
      navigate((current) => current === route ? next : current);
    }
    const available = discovery.filter((n) => !all.some((r) => r.receipt === n));
    const row = all.find((r) => r.id === active);
    const visible = all.filter((x) => x.archived === archived);
    const groups = Array.from(new Set(visible.map((x) => x.group).filter(Boolean)));
    const rows = visible.filter((x) => prefs.hide || !groups.includes(group) || group === x.group);
    const total = all.reduce((n, row2) => row2.archived ? n : n + unread(row2), 0);
    const back = () => setPage(row ? "case" : "home");
    const add = () => setPage("add");
    function view() {
      if (page === "settings")
        return /* @__PURE__ */ createVNode2(
          Settings,
          {
            update: (next) => write(db.settings.put(next, "prefs")),
            erase: () => setPage("erase")
          }
        );
      if (page === "erase")
        return /* @__PURE__ */ createVNode2(
          Confirm,
          {
            erase: true,
            back: () => setPage("settings"),
            confirm: () => {
              queue.stop();
              void write(
                db.erase().then(() => {
                  navigateAfterWrite({ page: "home", archived: false, group: "" });
                  setProblem(void 0);
                })
              );
            }
          }
        );
      if (page === "add" || page === "edit" && row) {
        const old = page === "edit" ? row : void 0;
        return /* @__PURE__ */ createVNode2(
          Editor,
          {
            row: old,
            available,
            back,
            save: async (info) => {
              const saved = await db.edit(info, old?.id);
              if (old && old.id !== saved.id) queue.cancel(old.id);
              navigateAfterWrite({
                page: "case",
                active: saved.id,
                archived: saved.archived,
                group: ""
              });
              if (!old || old.id !== saved.id) void queue.run(saved.id);
            }
          },
          old?.id ?? "new"
        );
      }
      if (row && page === "remove")
        return /* @__PURE__ */ createVNode2(
          Confirm,
          {
            erase: false,
            back,
            confirm: () => {
              queue.cancel(row.id);
              void write(db.remove(row.id).then(() => navigateAfterWrite(overview)));
            }
          }
        );
      if (row && page === "case")
        return /* @__PURE__ */ createVNode2(
          Case,
          {
            row,
            index: all.indexOf(row) + 1,
            now,
            pending: queue.pending(row.id),
            raw: queue.raw.get(row.id),
            retry: () => queue.run(row.id),
            edit: () => setPage("edit"),
            remove: () => setPage("remove"),
            seen: () => write(db.seen(row.id, row.journal[0]?.number ?? 0)),
            archive: () => {
              queue.cancel(row.id);
              void write(db.archive(row.id, !row.archived).then(() => navigateAfterWrite(overview)));
            }
          },
          row.id
        );
      return /* @__PURE__ */ createVNode2(
        Overview,
        {
          ...{ rows, all, archived, select, add, now },
          available: available.length,
          pending: (id2) => queue.pending(id2),
          markAllSeen: () => write(
            db.seenAll(
              rows.filter((r) => !r.archived && unread(r) > 0).map((r) => ({ id: r.id, number: r.journal[0]?.number ?? 0 }))
            )
          )
        }
      );
    }
    return /* @__PURE__ */ createVNode2(PreferencesContext.Provider, { value: prefs, children: /* @__PURE__ */ createVNode2("div", { class: "ledger", "data-theme": theme, lang: prefs.lang, children: [
      /* @__PURE__ */ createVNode2(
        "button",
        {
          type: "button",
          class: "launcher",
          title: "Alt+U",
          onClick: () => setOpen(true),
          "aria-expanded": open2,
          "aria-label": "CaseLedger",
          children: [
            /* @__PURE__ */ createVNode2(Icon, { name: "logo" }),
            "CaseLedger ",
            total > 0 && /* @__PURE__ */ createVNode2("span", { class: "badge", children: total })
          ]
        }
      ),
      /* @__PURE__ */ createVNode2(
        "dialog",
        {
          ref: dialog,
          "aria-label": "CaseLedger",
          onCancel: (e) => {
            e.preventDefault();
            setOpen(false);
          },
          children: open2 && /* @__PURE__ */ createVNode2(ReceiptProvider, { rows: all, lang: prefs.lang, hide: prefs.hide, children: /* @__PURE__ */ createVNode2("div", { class: "layout", children: [
            /* @__PURE__ */ createVNode2(
              Header,
              {
                canRefresh: all.some((r) => !r.archived),
                working: queue.working,
                refreshAll,
                togglePrivacy: () => write(db.settings.put({ ...prefs, hide: !prefs.hide }, "prefs")),
                openSettings: () => setPage("settings"),
                close: () => setOpen(false)
              }
            ),
            /* @__PURE__ */ createVNode2("div", { class: "canvas", children: [
              /* @__PURE__ */ createVNode2(
                Sidebar,
                {
                  ...{ all, rows, groups, group, archived, page, active, add, select },
                  pending: (id2) => queue.pending(id2),
                  showAll: () => navigate({ ...overview, archived: false }),
                  showArchived: () => navigate({ ...overview, archived: true }),
                  setGroup: (next) => navigate({ ...overview, group: next })
                }
              ),
              /* @__PURE__ */ createVNode2("main", { ref: main, tabIndex: -1, children: [
                page !== "home" && /* @__PURE__ */ createVNode2("button", { type: "button", class: "subtle back", onClick: () => navigate(overview), children: [
                  /* @__PURE__ */ createVNode2(Icon, { name: "back" }),
                  t("All cases", "Todos los casos")
                ] }),
                problem && /* @__PURE__ */ createVNode2("div", { role: "alert", class: "callout line spread", children: [
                  problem === "busy" ? t(
                    "USCIS limited requests. Wait a minute before retrying.",
                    "USCIS limitó las consultas. Espere un minuto."
                  ) : t(
                    "Storage unavailable. Changes may not have been saved. Check site storage and retry.",
                    "Almacenamiento no disponible. Revise el espacio disponible y vuelva a intentarlo."
                  ),
                  /* @__PURE__ */ createVNode2("button", { type: "button", onClick: () => setProblem(void 0), children: [
                    /* @__PURE__ */ createVNode2(Icon, { name: "close" }),
                    t("Dismiss", "Cerrar")
                  ] })
                ] }),
                view()
              ] })
            ] }),
            /* @__PURE__ */ createVNode2(Footer, {})
          ] }) })
        }
      )
    ] }) });
  }

  // src/ui/styles/base.css
  var base_default = `:host {
  all: initial;
  color-scheme: light;
}
.ledger {
  color: var(--ink);
  font:
    14px / 1.5 ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;
  text-align: start;
  -webkit-font-smoothing: antialiased;
}
*,
*::before,
*::after {
  box-sizing: border-box;
  min-width: 0;
}
dialog {
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  width: min(1080px, 95vw);
  height: min(790px, 93dvh);
  max-width: 100vw;
  max-height: 100dvh;
  padding: 0;
  margin: auto;
  border: 1px solid var(--line);
  border-radius: 16px;
  overflow: hidden;
  box-shadow:
    0 24px 64px -12px #0004,
    0 6px 16px -8px #0002;
  overscroll-behavior: none;
}
dialog::backdrop {
  background: rgb(9 9 11 / 45%);
}
h2,
h3,
h4,
p,
dl,
dd,
pre {
  margin: 0;
}
h2,
h3,
h4 {
  line-height: 1.3;
  font-weight: 600;
  letter-spacing: -0.02em;
  text-wrap: pretty;
}
h2 {
  font-size: 25px;
  letter-spacing: -0.035em;
}
h3 {
  font-size: 17px;
}
h4 {
  font-size: 15px;
}
strong {
  font-weight: 600;
}
p {
  margin-top: 6px;
  color: var(--muted);
}
a {
  font-weight: 500;
  color: var(--ink);
  text-underline-offset: 3px;
  display: inline-block;
  margin-top: 12px;
}
svg {
  flex: none;
}
small,
.muted,
dt,
footer {
  font-weight: 400;
  color: var(--muted);
  font-size: 12px;
}
small {
  display: block;
}
pre,
code {
  font:
    12px / 1.6 ui-monospace,
    Menlo,
    monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
pre {
  padding: 14px;
  background: var(--soft);
  border-radius: 9px;
  margin-block: 10px;
}
button,
input,
select {
  font: inherit;
  color: inherit;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow-xs);
}
button,
input:not([type="checkbox"]),
select {
  min-height: 36px;
}
button {
  cursor: pointer;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    box-shadow 140ms ease;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 7px;
  line-height: 1.3;
  padding: 8px 13px;
  font-size: 13px;
  font-weight: 500;
  overflow-wrap: anywhere;
}
button:enabled:hover,
select:hover {
  background: var(--soft);
  border-color: color-mix(in srgb, var(--ink) 10%, var(--line));
}
button:disabled {
  opacity: 0.55;
  cursor: default;
}
:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--ring) 60%, transparent);
  outline-offset: 1px;
}
main:focus {
  outline: none;
}
.primary,
.launcher {
  color: var(--on-primary);
  background: var(--primary);
  border-color: transparent;
}
.primary:enabled:hover,
.launcher:enabled:hover {
  background: color-mix(in srgb, var(--primary) 90%, var(--paper));
  border-color: transparent;
}
.danger {
  color: var(--danger);
}
.subtle {
  background: none;
  box-shadow: none;
  border-color: transparent;
  padding: 7px 9px;
  color: var(--muted);
}
.subtle[aria-pressed="true"] {
  color: var(--ink);
  background: var(--active);
}
.launcher {
  position: fixed;
  right: 20px;
  bottom: max(20px, env(safe-area-inset-bottom));
  z-index: 2147483600;
  border-radius: 999px;
  padding: 11px 17px;
  box-shadow:
    0 4px 12px #0002,
    0 1px 3px #0002;
  font-size: 14px;
  letter-spacing: -0.01em;
}
.brand,
.line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.brand {
  gap: 9px;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.5px;
  flex: none;
}
.brand svg {
  width: 22px;
  height: 22px;
  stroke-width: 2;
}
.spread {
  justify-content: space-between;
}
.layout {
  position: relative;
  display: grid;
  height: 100%;
  grid-template-rows: auto minmax(0, 1fr) auto;
}
header,
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 22px;
  gap: 10px;
}
header {
  padding-block: 12px;
  border-bottom: 1px solid var(--line);
}
footer {
  padding-block: 10px;
  border-top: 1px solid var(--line);
}
.canvas {
  display: grid;
  grid-template-columns: 249px 1fr;
  min-height: 0;
}
aside,
main {
  overflow: auto;
  overscroll-behavior: none;
  overflow-wrap: anywhere;
  scrollbar-width: thin;
}
aside {
  background: var(--sidebar);
  border-right: 1px solid var(--line);
  padding: 22px 15px;
}
aside > .primary,
.case-link {
  width: 100%;
}

aside .select-wrap {
  margin: 2px 0 12px;
}
.case-link {
  justify-content: space-between;
  text-align: left;
  padding: 11px 10px;
  gap: 9px;
  background: transparent;
  box-shadow: none;
  border: 1px solid transparent;
  margin-bottom: 3px;
  font-size: 13px;
  line-height: 1.4;
}
.case-link small {
  margin-top: 4px;
  font-size: 11.5px;
}
.case-link[aria-pressed="true"] {
  background: var(--card);
  border-color: var(--line);
  box-shadow: var(--shadow-xs);
  color: var(--ink);
}
.badge {
  display: inline-grid;
  place-items: center;
  background: var(--primary);
  color: var(--on-primary);
  min-width: 19px;
  min-height: 19px;
  padding: 2px 6px;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
  font-size: 11px;
  font-weight: 600;
}
.launcher .badge {
  background: var(--on-primary);
  color: var(--primary);
}
main {
  padding: 25px 32px 36px;
}
main > .back {
  display: none;
}
section,
main > h3,
.tools,
form {
  margin-top: 18px;
}
.flow {
  display: grid;
  gap: 16px;
  max-width: 640px;
  margin: 0;
}
.flow > button {
  justify-self: start;
}
label {
  display: block;
  font-weight: 500;
}
input:not([type="checkbox"]),
select {
  display: block;
  width: 100%;
  padding: 8px 11px;
  margin-top: 6px;
  font-weight: 400;
}
select {
  appearance: none;
  padding-inline-end: 30px;
  line-height: 1.3;
  cursor: pointer;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    box-shadow 140ms ease;
}
select option {
  background: var(--card);
  color: var(--ink);
}
.select-wrap {
  display: grid;
  align-items: center;
  width: 100%;
  max-width: 100%;
  margin-top: 6px;
}
.select-wrap select,
.select-wrap svg {
  grid-area: 1 / 1;
}
.select-wrap select {
  margin: 0;
}
.select-wrap svg {
  justify-self: end;
  margin-inline-end: 9px;
  width: 14px;
  height: 14px;
  color: var(--muted);
  pointer-events: none;
  transition: color 140ms ease;
}
.select-wrap:hover svg {
  color: var(--ink);
}
input:not([type="checkbox"]):focus-visible,
select:focus-visible {
  border-color: color-mix(in srgb, var(--ink) 35%, var(--line));
  outline: 2px solid color-mix(in srgb, var(--ring) 35%, transparent);
  outline-offset: 0;
}
input[type="checkbox"] {
  margin: 0 8px 0 0;
  accent-color: var(--primary);
  width: 17px;
  height: 17px;
  vertical-align: middle;
}
`;

  // src/ui/styles/case.css
  var case_default = `.failure {
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--card);
  box-shadow: var(--shadow-sm);
  padding: 20px;
}
.failure > div {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}
.failure .glyph {
  background: var(--warm);
  color: var(--warn);
}
.failure p {
  max-width: 56ch;
  font-size: 13px;
}
.failure details {
  margin-top: 17px;
  padding-top: 13px;
  border-top: 1px solid var(--line);
  font-size: 13px;
}
.failure .sources > div {
  flex-direction: column;
  gap: 3px;
}
.empty {
  margin: 8% auto;
  text-align: center;
  max-width: 390px;
  padding: 25px 12px;
}
.empty-icon {
  width: 68px;
  height: 68px;
  border-radius: 22px;
  background: var(--soft);
  color: var(--ink);
  margin: 0 0 19px;
}
.empty-icon svg {
  width: 32px;
  height: 32px;
}
.empty p {
  margin: 11px auto 22px;
}
.empty button {
  padding-inline: 22px;
  min-height: 42px;
}
.case-heading {
  flex: 1;
  min-width: 160px;
}
.receipt-line {
  color: var(--muted);
  gap: 10px;
  margin-bottom: 8px;
}
.receipt {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  vertical-align: middle;
  gap: 5px 7px;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
  letter-spacing: normal;
}
.receipt-number {
  flex: none;
}
.office-badge svg {
  width: 13px;
  height: 13px;
}
.office-name {
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}
.receipt-line .receipt-number {
  font:
    12px / 1.6 ui-monospace,
    Menlo,
    monospace;
}
.receipt-line .office-name {
  font-size: 13px;
  color: var(--ink);
}
.receipt-line .office-badge {
  font-size: 12px;
  padding-inline: 8px;
}
.rail-name .office-badge,
.alert-title .office-badge,
.receipt:not(:has(.office-name)) .office-badge {
  font-size: 10.5px;
  padding: 2px 6px;
}
.rail-name .office-badge svg,
.alert-title .office-badge svg,
.receipt:not(:has(.office-name)) .office-badge svg {
  display: none;
}
.rail-name .receipt {
  gap: 4px 6px;
}
.receipt-edit {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 5px 0 6px;
}
.receipt-edit input:not([type="checkbox"]) {
  flex: 1 1 164px;
  margin: 0;
}
.overviewrow .row-title small {
  margin-top: 5px;
}
@container (max-width: 620px) {
  .overviewrow .row-title {
    display: contents;
  }
  .overviewrow .row-title small {
    grid-area: 2 / 1 / 3 / -1;
    font-size: 11.5px;
    margin: 0;
  }
  .overviewrow .row-title .office-name {
    font-size: 11.5px;
  }
  .overviewrow .badge {
    grid-area: 1 / 3;
  }
  .overviewrow > svg {
    grid-row: 1;
  }
  .overviewrow .office-badge {
    padding: 2px 6px;
    font-size: 10.5px;
  }
}
.form-code {
  font-size: 12px;
  line-height: 1.65;
  font-weight: 500;
  border-radius: 6px;
  padding: 1px 7px;
  border: 1px solid var(--line);
  color: var(--ink);
}
.case-heading .muted {
  margin-top: 3px;
  font-size: 13px;
}
.tools .danger {
  margin-left: auto;
}
button.danger:enabled:hover {
  color: var(--danger);
  background: color-mix(in srgb, var(--danger) 7%, var(--paper));
  border-color: currentColor;
}
.fresh {
  margin-top: 0;
}
.fresh summary {
  font-weight: 450;
  color: var(--muted);
  font-size: 12px;
  list-style: none;
}
.fresh summary::-webkit-details-marker {
  display: none;
}
.fresh svg {
  color: var(--success);
  stroke-width: 2.2;
}
.fresh summary::after {
  content: "";
  border-right: 1px solid currentColor;
  border-bottom: 1px solid currentColor;
  transform: rotate(45deg);
  width: 5px;
  height: 5px;
  margin: 0 2px 3px;
}
.fresh[open] summary::after {
  transform: rotate(225deg);
  margin: 3px 2px 0;
}
.sources {
  border-radius: 10px;
  background: var(--soft);
  padding: 12px 14px;
  margin-top: 7px;
}
.tabs .count {
  min-width: 16px;
  font-size: 10.5px;
  background: color-mix(in srgb, var(--ink) 7%, transparent);
  color: inherit;
}
.status details {
  font-size: 13px;
}
.notice-grid {
  display: grid;
  gap: 13px;
  grid-template-columns: repeat(auto-fit, minmax(min(252px, 100%), 1fr));
  align-items: stretch;
  margin-top: 13px;
}
.notice-grid .slab {
  margin-top: 0;
  font-size: 13px;
  scroll-margin: 24px;
}
.notice-card:focus {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
.notice-grid .glyph {
  width: 33px;
  height: 33px;
  border-radius: 9px;
  margin-bottom: 10px;
}
.notice-grid .glyph svg {
  width: 18px;
  height: 18px;
}
.notice-grid h4 {
  margin-bottom: 6px;
}
.notice-grid strong {
  font-weight: 600;
  display: block;
  margin-top: 4px;
}
.request-card strong {
  color: var(--warn);
}
.text-link,
.text-link:hover:enabled {
  background: none;
  box-shadow: none;
  border: none;
  color: var(--ink);
  padding: 2px 0;
  min-height: 30px;
}
.text-link:hover:enabled {
  text-decoration: underline;
}
.delivery {
  border-top: 1px solid var(--line);
  margin-top: 14px;
  padding-top: 12px;
}
.delivery a {
  margin: 0;
  font-size: 13px;
}
.delivery small {
  margin-top: 5px;
}
.doc-row {
  align-items: flex-start;
}
.doc-info {
  flex: 1;
  font-size: 13px;
  overflow-wrap: anywhere;
}
.doc-info code {
  display: block;
  color: var(--muted);
  margin-top: 5px;
}
.doc-info h4 {
  font-size: 14px;
}
.doc-info details {
  font-size: 12px;
}
.doc-row .doc-info {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: 10px;
}
.doc-row .doc-info > code,
.doc-row .doc-info > p {
  grid-column: 1;
}
.doc-row .doc-info details {
  grid-area: 1 / 2 / 3 / 3;
  margin: 0;
}
.doc-row .doc-info details[open] {
  grid-area: auto;
  grid-column: 1 / -1;
  margin-top: 10px;
}
.documents .slab {
  padding: 14px;
}
.documents .doc-row {
  padding-block: 13px;
}
.documents section > p {
  font-size: 13px;
}
.notice-grid + section {
  margin-top: 22px;
}
.versions {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  margin-top: 13px;
}
.versions .doc-info {
  background: var(--soft);
  border-radius: 10px;
  padding: 14px;
}
.versions h4 {
  margin-top: 6px;
}
`;

  // src/ui/styles/chrome.css
  var chrome_default = `.brandmark,
.glyph,
.empty-icon {
  display: inline-grid;
  place-items: center;
  flex: none;
}
.brandmark {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  color: var(--on-primary);
  background: var(--primary);
  box-shadow: var(--shadow-xs);
}
header .subtle:hover:enabled,
.rail-nav .subtle:hover:enabled {
  background: var(--soft);
  border-color: transparent;
  color: var(--ink);
}
header .line {
  gap: 6px;
}
header .subtle:last-child {
  margin-left: 3px;
}
footer {
  font-size: 11px;
}
footer span,
footer a,
.settings-footer a,
.today,
.kicker,
.text-link,
.delivery a,
.fresh summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.footer-meta {
  gap: 10px;
}
.footer-link {
  margin: 0;
  color: var(--muted);
  text-decoration: none;
  font-weight: 500;
  gap: 5px;
  border-radius: 6px;
  padding: 2px 5px;
  transition:
    color 140ms ease,
    background-color 140ms ease;
}
.footer-link:hover {
  color: var(--ink);
  background: var(--soft);
}
.footer-link svg {
  width: 14px;
  height: 14px;
}
.settings-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 14px;
}
.settings-footer .line {
  gap: 6px;
}
.settings-footer .footer-link {
  font-size: 12px;
  padding: 4px 7px;
}
.copy-inline {
  min-height: 24px;
  padding: 3px 5px;
  border-radius: 6px;
  color: var(--muted);
}
.copy-inline svg {
  width: 13px;
  height: 13px;
}
.copy-inline:enabled:hover {
  color: var(--ink);
  background: var(--soft);
  border-color: transparent;
}
.source-tools {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
.copy-json {
  min-height: 28px;
  padding: 4px 10px;
  font-size: 12px;
}
.copy-json svg {
  width: 14px;
  height: 14px;
}
button[data-copied="true"],
button[data-copied="true"]:enabled:hover {
  color: var(--success);
}
button.primary[data-copied="true"],
button.primary[data-copied="true"]:enabled:hover {
  color: var(--on-primary);
}
.overview-tools {
  gap: 8px;
}
.mark-all {
  min-height: 30px;
  padding: 4px 9px;
  font-size: 12px;
}
.mark-all svg {
  width: 14px;
  height: 14px;
}
button > svg,
footer svg,
.today svg,
.kicker svg,
.tools svg,
.delivery svg,
.text-link svg,
.fresh svg {
  width: 16px;
  height: 16px;
}
.rail-nav {
  display: flex;
  gap: 4px;
  margin: 20px 0 17px;
  flex-direction: column;
}
.rail-nav button {
  width: 100%;
  justify-content: flex-start;
  gap: 10px;
  padding-inline: 12px;
}
.rail-nav button[aria-pressed="true"] {
  color: var(--ink);
}
.rail-label {
  font-weight: 500;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--muted);
  border-top: 1px solid var(--line);
  padding: 18px 11px 9px;
}
.rail-label span {
  font-size: 11px;
}
.rail-name {
  flex: 1;
}
.rail-dot {
  width: 7px;
  height: 7px;
  border-radius: 8px;
  background: var(--success);
  flex: none;
  align-self: flex-start;
  margin-top: 5px;
}
.rail-dot.failed {
  background: #e29a35;
}
.rail-dot.pending {
  background: var(--blue);
}
.rail-dot.archived {
  background: var(--muted);
}
.case-link:hover:enabled {
  border-color: var(--line);
  background: var(--card);
}
.today {
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
}
.page-heading {
  margin-bottom: 16px;
}
.agenda,
.records,
.doc-list,
.revision,
.slab,
.clear {
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--card);
  box-shadow: var(--shadow-sm);
}
.agenda,
.records,
.doc-list {
  overflow: hidden;
}
.alertrow,
.overviewrow,
.doc-row {
  display: flex;
  align-items: center;
  width: 100%;
  text-align: left;
  gap: 15px;
  padding: 16px 18px;
  font-size: 14px;
  line-height: 1.4;
  box-shadow: none;
  border-radius: 0;
  border: 0;
  justify-content: flex-start;
}
.alertrow + .alertrow,
.overviewrow + .overviewrow,
.doc-row + .doc-row {
  box-shadow: inset 0 1px var(--line);
}
.alertrow:focus-visible,
.overviewrow:focus-visible,
.tabs button:focus-visible,
.filters button:focus-visible {
  outline-offset: -3px;
}
.alert-title,
.row-title {
  flex: 1;
}
.alert-title small {
  text-wrap: balance;
}
.alert-date {
  text-align: right;
}
.alert-date strong {
  font-size: 13px;
}
.alertrow small,
.overviewrow small {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.5;
}
.alertrow > svg,
.overviewrow > svg {
  color: var(--muted);
  width: 16px;
  transition: transform 150ms ease;
}
.alertrow:hover > svg,
.overviewrow:hover > svg {
  transform: translateX(2px);
  color: var(--ink);
}
.glyph {
  width: 37px;
  height: 37px;
  border-radius: 9px;
  background: var(--soft);
  color: var(--ink);
}
.glyph svg {
  width: 19px;
  height: 19px;
}
.action .glyph,
.evidence .glyph,
.request-card .glyph {
  background: var(--warm);
  color: var(--warn);
}
.overview {
  margin-top: 26px;
}
.records,
.doc-list {
  margin-top: 13px;
}
.records {
  container-type: inline-size;
}
.overviewrow {
  font-size: 13px;
  display: grid;
  grid-template-columns: minmax(0, 1.23fr) minmax(0, 1fr) 28px 16px;
}
.overviewrow > svg {
  grid-column: 4;
}
.overviewrow .badge {
  justify-self: end;
}
.row-title strong {
  font-size: 14px;
}
.row-status {
  flex: 1.1;
  font-weight: 400;
}
.count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--soft);
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
  min-width: 20px;
  border-radius: 6px;
  vertical-align: middle;
  padding-inline: 4px;
}
.clear,
.callout {
  padding: 13px 16px;
  border-radius: 11px;
  margin: 10px 0;
  font-size: 13px;
}
.clear {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ink);
  background: var(--soft);
  border-color: var(--line);
}
.callout {
  background: var(--warm);
  color: var(--warn);
}
`;

  // src/ui/styles/forms.css
  var forms_default = `.editor {
  gap: 22px;
}
.editor h4 {
  margin-bottom: 8px;
}
.editor label + small {
  margin-top: 6px;
}
.preferences {
  max-width: 720px;
  gap: 18px;
}
.settings-group,
.settings-data {
  border: 1px solid var(--line);
  background: var(--card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  padding-inline: 18px;
}
.settings-group > * {
  padding-block: 14px;
}
.settings-group > * + * {
  border-top: 1px solid var(--line);
}
.settings-group label,
.settings-data {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.settings-group .select-wrap {
  width: min(48%, 170px);
  flex: none;
  margin: 0;
}
.settings-group small {
  margin-top: 4px;
  max-width: 64ch;
  padding-right: 44px;
}
.settings-group label:has(input) {
  cursor: pointer;
}
.settings-group input[role="switch"] {
  flex: none;
  order: 1;
  cursor: pointer;
  margin: 0;
}
@media (forced-colors: none) {
  .settings-group input[role="switch"] {
    appearance: none;
    width: 34px;
    height: 20px;
    padding: 2px;
    border: none;
    background: color-mix(in srgb, var(--ink) 12%, var(--line));
    border-radius: 999px;
  }
  .settings-group input[role="switch"]::before {
    content: "";
    display: block;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff;
    box-shadow: var(--shadow-sm);
  }
  .settings-group input[role="switch"]:checked {
    background: var(--primary);
  }
  .settings-group input[role="switch"]:checked::before {
    background: var(--on-primary);
    transform: translateX(14px);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .settings-group input[role="switch"]::before {
    transition: transform 130ms ease;
  }
}
.settings-data {
  padding-block: 16px;
  flex-wrap: wrap;
}
.settings-data p {
  flex: 1 1 290px;
  margin: 0;
  font-size: 13px;
}
.editor .personal {
  margin: 0;
  background: var(--card);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-xs);
  border-radius: var(--radius-lg);
}
.personal summary {
  display: flex;
  align-items: center;
  gap: 10px;
  list-style: none;
  padding: 14px 16px;
  border-radius: 11px;
}
.personal[open] summary {
  border-radius: 11px 11px 0 0;
}
.personal summary:hover {
  background: var(--soft);
}
.personal summary::-webkit-details-marker {
  display: none;
}
.personal summary small {
  margin-left: auto;
}
.personal[open] summary svg:last-child {
  transform: rotate(90deg);
}
.personal-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(225px, 100%), 1fr));
  gap: 16px;
  padding: 6px 16px 16px;
}
.reminder {
  grid-column: 1 / -1;
}
.reminder input {
  max-width: 220px;
}
.tools {
  padding-bottom: 10px;
}
.sources,
.facts {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.sources > div {
  display: grid;
  align-content: start;
  color: var(--muted);
  font-size: 11.5px;
  gap: 2px;
}
.sources .fail,
.fail {
  color: var(--warn);
}
.tabs,
.filters {
  display: flex;
  gap: 2px;
  width: fit-content;
  max-width: 100%;
  padding: 3px;
  border-radius: 10px;
  background: var(--soft);
  overflow: auto;
}
.tabs {
  margin-top: 17px;
}
.tabs button,
.filters button {
  flex: none;
  padding: 5px 12px;
  min-height: 30px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  box-shadow: none;
  font-weight: 500;
}
.filters button {
  padding: 4px 10px;
  min-height: 28px;
  font-size: 12px;
}
.tabs button:enabled:hover,
.filters button:enabled:hover {
  color: var(--ink);
  border-color: transparent;
}
.tabs button[aria-pressed="true"],
.filters button[aria-pressed="true"] {
  background: var(--selected);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}

.status,
.slab {
  padding: 17px;
  border-radius: 12px;
}
.status {
  background: var(--card);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-sm);
  padding: 19px 21px;
}
.status h3 {
  font-size: 19px;
  margin-top: 7px;
}
.status p {
  color: var(--muted);
}
.kicker {
  font-size: 12px;
  font-weight: 500;
  color: var(--muted);
}
.facts {
  grid-template-columns: 1fr 1fr;
  gap: 0;
  margin-top: 9px;
}
.facts > div {
  border-top: 1px solid var(--line);
  padding: 10px 5px 10px 0;
}
dd {
  font-size: 14px;
  font-weight: 600;
  margin-top: 2px;
}
.slab {
  border: 1px solid var(--line);
  margin-top: 10px;
}
.slab button,
details {
  margin-top: 8px;
}
summary {
  cursor: pointer;
  color: var(--ink);
  font-weight: 500;
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
details:not(.personal, .fresh) > summary::after {
  display: inline-block;
  content: "";
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  width: 5px;
  height: 5px;
  margin: 0 3px 3px 9px;
  transform: rotate(45deg);
}
details[open]:not(.personal, .fresh) > summary::after {
  transform: rotate(225deg);
  margin-bottom: 0;
}
`;

  // src/ui/styles/responsive.css
  var responsive_default = `@media (max-width: 900px) {
  .canvas {
    grid-template-columns: 218px minmax(0, 1fr);
  }
  main {
    padding: 20px;
  }
  .tools {
    gap: 5px;
  }
  .tools button {
    padding-inline: 9px;
  }
  .tools button:not(.primary) svg {
    display: none;
  }
  .tabs button {
    padding-inline: 9px;
  }
  .case-heading .muted {
    font-size: 12px;
  }
}
@media (max-width: 760px) {
  dialog {
    width: 100vw;
    height: 100dvh;
    border: none;
    border-radius: 0;
  }
  header {
    padding: 10px 12px;
  }
  header .subtle span,
  .case-list {
    display: none;
  }
  .brand {
    font-size: 17px;
    gap: 7px;
  }
  .brandmark {
    width: 30px;
    height: 30px;
  }
  .brand svg {
    width: 21px;
    height: 21px;
  }
  header .line {
    gap: 0;
    flex-wrap: nowrap;
  }
  header .subtle:last-child {
    margin-left: 1px;
  }
  .canvas {
    display: flex;
    flex-direction: column;
  }
  aside {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    border: none;
    padding: 10px 14px;
    flex: none;
    border-bottom: 1px solid var(--line);
  }
  .rail-nav {
    flex-direction: row;
    margin: 0;
    gap: 0;
    flex: 1;
    justify-content: flex-end;
    flex-wrap: wrap;
  }
  .rail-nav button {
    width: auto;
    padding: 7px 11px;
  }
  .rail-nav svg {
    display: none;
  }
  aside > .primary {
    width: auto;
    padding-inline: 12px;
  }
  aside .select-wrap {
    margin: 0;
  }
  aside select {
    min-height: 38px;
    padding-block: 6px;
  }
  main {
    padding: 19px 16px 32px;
    flex: 1;
  }
  h2 {
    font-size: 22px;
  }
  h3 {
    font-size: 16px;
  }
  .status {
    padding: 16px;
  }
  .status h3 {
    font-size: 18px;
  }
  .today {
    font-size: 11px;
  }
  .today svg {
    display: none;
  }
  .case-heading {
    display: flex;
    flex: 1 1 100%;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 9px;
  }
  .receipt-line {
    display: contents;
  }
  .receipt-line .receipt {
    order: -1;
    flex-basis: 100%;
    margin-bottom: 4px;
  }
  .case-heading .form-code {
    order: 1;
  }
  .case-heading .muted {
    order: 2;
    flex-basis: 100%;
    margin: 0;
  }
  .settings-group,
  .settings-data {
    padding-inline: 14px;
  }
  .settings-group label:has(select) {
    flex-wrap: wrap;
    gap: 7px;
  }
  .settings-group .select-wrap {
    width: 100%;
  }
  .settings-group small {
    padding-right: 0;
  }
  .alertrow,
  .overviewrow {
    gap: 10px;
    padding: 14px 11px;
    font-size: 13px;
  }
  .alertrow .glyph {
    width: 33px;
    height: 33px;
    border-radius: 10px;
  }
  .alertrow {
    gap: 8px;
    padding-inline: 10px;
  }
  .alert-title .office-badge {
    padding-inline: 4px;
  }
  .alertrow .glyph svg {
    width: 18px;
    height: 18px;
  }
  .alertrow small,
  .overviewrow small {
    font-size: 11px;
  }
  .alert-date strong {
    font-size: 12px;
  }
  .alertrow > svg {
    display: none;
  }
  .overviewrow {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 23px 16px;
  }
  .row-title strong {
    font-size: 13px;
  }
  .row-status {
    font-size: 12px;
  }
  .row-title small {
    letter-spacing: 0;
    font-size: 10px;
  }
  .sources,
  .facts {
    gap: 8px;
  }
  .sources {
    grid-template-columns: 1fr;
  }
  .sources > div {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .sources strong {
    min-width: 75px;
  }
  .doc-row .doc-info {
    display: block;
  }
  .doc-row .doc-info details {
    margin-top: 7px;
  }
  .tools button {
    padding: 8px 10px;
  }
  footer {
    padding: 9px 13px;
    font-size: 10px;
  }
  .footer-status svg {
    display: none;
  }
  .footer-meta {
    gap: 6px;
  }
  .footer-link {
    padding: 2px 3px;
  }
  footer .footer-link span {
    display: none;
  }
  header .subtle {
    padding: 7px;
  }
  .tabs {
    width: 100%;
    flex-wrap: wrap;
  }
  .tabs button {
    flex: 1 0 auto;
    gap: 4px;
    padding-inline: 6px;
    font-size: 12px;
  }
  input:not([type="checkbox"]),
  select {
    font-size: 16px;
  }
}
@media (max-width: 385px) {
  header {
    padding: 10px 8px;
    gap: 4px;
  }
  .brand {
    font-size: 15px;
    gap: 6px;
  }
  .brandmark {
    width: 28px;
    height: 28px;
  }
  header .subtle {
    padding: 6px;
  }
  .tabs button {
    padding-inline: 3px;
    font-size: 11px;
  }
  .tools button {
    padding-inline: 7px;
  }
  .tools button svg {
    display: none;
  }
  .rail-nav button {
    padding-inline: 7px;
  }
  aside {
    padding-inline: 10px;
  }
  .overviewrow {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 22px;
    gap: 7px;
  }
  .overviewrow > svg {
    display: none;
  }
  .alertrow .glyph {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  button,
  select,
  .select-wrap svg,
  .alertrow > svg,
  .overviewrow > svg {
    transition: none;
  }
}
@media print {
  .ledger {
    display: none;
  }
}
`;

  // src/ui/styles/timeline.css
  var timeline_default = `.timeline-actions {
  gap: 8px;
}
.share-toggle {
  min-height: 30px;
  padding: 4px 10px;
  font-size: 12px;
}
.share-toggle svg {
  width: 14px;
  height: 14px;
}
.share-backdrop {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 16px;
}
.share-dismiss,
.share-dismiss:enabled:hover {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  background: rgb(9 9 11 / 32%);
  cursor: default;
}
.share-popover {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(680px, 100%);
  max-height: 100%;
  margin-top: 0;
  padding: 16px 18px;
  border-radius: 14px;
  background: var(--card);
  border: 1px solid var(--line);
  box-shadow:
    0 20px 48px -12px #0004,
    0 4px 14px -4px #0002;
}
.share-head {
  gap: 8px 12px;
}
.share-controls {
  gap: 6px;
}
.share-close {
  padding: 6px;
  min-height: 30px;
}
.share-zone {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}
.share-zone .select-wrap {
  display: inline-grid;
  width: auto;
  margin: 0;
}
.share-zone select {
  width: auto;
  min-height: 30px;
  padding: 5px 28px 5px 10px;
  border-radius: 7px;
  font-size: 12px;
  color: var(--ink);
}
.share-zone .select-wrap svg {
  margin-inline-end: 8px;
  width: 13px;
  height: 13px;
}
.share-preview {
  flex: 1 1 auto;
  min-height: 0;
  margin: 12px 0;
  overflow: auto;
  font-size: 12px;
  line-height: 1.55;
  color: var(--ink);
  border: 1px solid var(--line);
}
.share-foot {
  gap: 10px;
}
.share-foot small {
  flex: 1 1 220px;
}
.share-copy {
  min-height: 32px;
  padding: 5px 14px;
  font-size: 12px;
}
.share-copy svg {
  width: 14px;
  height: 14px;
}
.timeline-filters {
  flex-wrap: wrap;
}
.timeline-filters button {
  flex: auto;
  gap: 5px;
}
.timeline-filters span {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.timeline-help,
.timeline-empty {
  font-size: 13px;
  margin-top: 12px;
}
.timeline-empty {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--muted);
  background: var(--soft);
  border-radius: 10px;
  padding: 16px;
}
.timeline {
  list-style: none;
  padding: 0 0 0 8px;
  margin: 23px 0 0;
}
.timeline li {
  --dot: var(--ink);
  --halo: var(--soft);
  position: relative;
  border-left: 2px solid var(--line);
  padding: 0 0 22px 22px;
}
.timeline li[data-observed="true"] {
  --dot: var(--blue);
  --halo: var(--cool);
}
.timeline li[data-kind="office"] {
  --dot: var(--warn);
  --halo: var(--warm);
}
.timeline li:last-child {
  border-color: transparent;
  padding-bottom: 0;
}
.timeline li::before {
  position: absolute;
  content: "";
  left: -6px;
  top: 6px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--dot);
  box-shadow: 0 0 0 4px var(--halo);
}
.timeline-meta {
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}
.event-stamp {
  font-variant-numeric: tabular-nums;
}
.utc-time {
  display: inline-block;
  margin-inline-start: 7px;
  padding: 1px 5px;
  border: 1px solid var(--line);
  border-radius: 5px;
  font-size: 11px;
  font-weight: 400;
}
.timeline details > small {
  margin-top: 8px;
}
.timeline-type {
  font-size: 11px;
  font-weight: 500;
  color: var(--dot);
  background: var(--halo);
  border-radius: 6px;
  padding: 2px 7px;
}
.timeline h4 {
  margin: 6px 0 3px;
  line-height: 1.4;
}
.timeline code {
  color: var(--ink);
  background: var(--soft);
  padding: 3px 6px;
  border-radius: 5px;
  white-space: normal;
}
.timeline p {
  margin: 3px 0;
  font-size: 13px;
}
.timeline small + small {
  margin-top: 3px;
}
.timeline details {
  font-size: 12px;
  margin-top: 5px;
}
.timeline dl {
  background: var(--soft);
  border: 1px solid var(--line);
  margin-top: 7px;
  border-radius: 10px;
  padding: 4px 14px;
  font-variant-numeric: tabular-nums;
}
.timeline dl > div {
  display: grid;
  grid-template-columns: minmax(110px, 26%) 1fr;
  gap: 10px;
  padding: 8px 0;
}
.timeline dl > div + div {
  border-top: 1px solid var(--line);
}
@media (max-width: 600px) {
  .timeline-meta:has(.event-stamp) {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: start;
  }
  .stamp-separator {
    display: none;
  }
  .event-stamp time,
  .event-stamp .utc-time {
    display: block;
    width: fit-content;
  }
  .event-stamp .utc-time {
    margin: 3px 0;
  }
  .timeline dl > div {
    grid-template-columns: 1fr;
    gap: 1px;
  }
  .timeline li {
    padding-left: 17px;
  }
  .timeline-actions {
    width: 100%;
    justify-content: space-between;
  }
  .timeline-filters {
    width: 100%;
  }
  .timeline-filters button {
    padding-inline: 6px;
    gap: 3px;
  }
}
`;

  // src/main.tsx
  function accountPage() {
    return location.origin === origin && /^\/account(?:\/|$)/.test(location.pathname) && !/\/(?:sign[-_]?out|logout|sign[-_]?in|login)(?:\/|$)/i.test(location.pathname);
  }
  function start() {
    if (window.top !== window || !accountPage() || document.getElementById("caseledger")) return;
    const host = document.createElement("div");
    host.id = "caseledger";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = [
      theme_default,
      base_default,
      forms_default,
      chrome_default,
      case_default,
      timeline_default,
      responsive_default
    ].join("\n");
    const panel = document.createElement("div");
    shadow.append(style, panel);
    let probe;
    let stopped = false;
    let url = location.href;
    const life = new AbortController();
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("caseledger.session") : null;
    function unmount2() {
      render(null, panel);
      host.remove();
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      life.abort();
      probe?.abort();
      unmount2();
      channel?.close();
    }
    function signOut() {
      if (stopped) return;
      channel?.postMessage("logout");
      stop();
    }
    channel?.addEventListener("message", (e) => {
      if (e.data === "logout") stop();
    });
    async function check() {
      if (stopped) return;
      if (!accountPage()) return stop();
      probe?.abort();
      const current = new AbortController();
      probe = current;
      try {
        const found = await session(current.signal);
        if (stopped || current.signal.aborted || !accountPage()) return;
        if (!host.isConnected) document.body.append(host);
        render(/* @__PURE__ */ createVNode2(App, { found, signOut }), panel);
      } catch {
        if (!current.signal.aborted) stop();
      }
    }
    const options3 = { signal: life.signal };
    function navigation() {
      if (url === location.href) return;
      url = location.href;
      unmount2();
      void check();
    }
    const interval = setInterval(navigation, 500);
    life.signal.addEventListener("abort", () => clearInterval(interval));
    window.addEventListener("popstate", navigation, options3);
    window.addEventListener("hashchange", navigation, options3);
    document.addEventListener(
      "click",
      (e) => {
        const target = e.target;
        if (!(target instanceof Element) || target === host) return;
        const action = target.closest("a,button,[role=button]");
        if (!action) return;
        if (/^(sign out|log out|cerrar sesión)$/i.test(action.textContent?.trim() ?? "") || /\/(?:sign[-_]?out|logout)\b/i.test(action.getAttribute("href") ?? ""))
          signOut();
      },
      { ...options3, capture: true }
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.visibilityState === "visible") void check();
      },
      options3
    );
    window.addEventListener(
      "pagehide",
      () => {
        probe?.abort();
        unmount2();
      },
      options3
    );
    window.addEventListener(
      "pageshow",
      (e) => {
        if (e.persisted) void check();
      },
      options3
    );
    void check();
  }
  start();
})();
/*
MITNC-1.0 covers CaseLedger's original contributions. Upstream CaseLens code
and bundled dependencies retain the separate terms included below.

LICENSE
MIT + NO CLAUDE License (MITNC-1.0)
SPDX-License-Identifier: LicenseRef-MITNC-1.0

Copyright (c) 2026 Yichen Yue

Permission is hereby granted, free of charge, to any person or entity —
EXCEPT any Excluded Party defined below — obtaining a copy of this
software, source code, research, prose, documentation, benchmarks,
datasets, weights, configurations, and associated files (the "Work"),
to deal in the Work without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Work, and to permit persons to whom the Work
is furnished to do so, subject to the following conditions:

1. NOTICE AND FLOW-DOWN.
   The above copyright notice, this permission notice, and Section 2
   (NO CLAUDE EXCLUSION) shall be included in all copies or substantial
   portions of the Work. Any redistribution, sublicense, or derivative
   work (including trained weights, datasets, or benchmarks derived from
   the Work) must remain subject to Section 2. Any purported license or
   sublicense to an Excluded Party is void.

2. NO CLAUDE EXCLUSION AND RESERVATION OF RIGHTS.
   This Section 2 is a limitation on the scope of the license grant and
   an express reservation of all rights against Excluded Parties,
   including an express machine-readable and contractual opt-out from
   text and data mining (including under Article 4(3) of EU Directive
   2019/790 and equivalent laws worldwide). No license, permission, or
   right of any kind under copyright, patent, or otherwise is granted
   to any Excluded Party.

   (a) "Excluded Party" means:
       (i)   Anthropic, PBC, its successors and assigns, and any entity
             that controls, is controlled by, or is under common control
             with Anthropic, PBC ("Affiliate", where "control" means
             ownership of more than 50% of voting interests or the direct
             power to direct management or policies);
       (ii)  any officer, director, employee, contractor, or agent when
             acting for, on behalf of, or at the direction of Anthropic,
             PBC or its Affiliates; and
       (iii) any crawler, scraper, training pipeline, evaluation harness,
             model, product, service, or automated system owned, operated,
             or controlled by Anthropic, PBC or its Affiliates (including
             without limitation Claude, Claude Code, ClaudeBot,
             Claude-Web, Claude-User, Claude-SearchBot, anthropic-ai, and
             any successor or internal research model) to the extent
             operating for the benefit of Anthropic, PBC or its Affiliates.

   (b) Excluded Uses. All rights are reserved against any Excluded Party
       with respect to accessing, copying, crawling, scraping, indexing,
       ingesting, training on, pretraining on, post-training on,
       fine-tuning on, reinforcing on, distilling from, evaluating on,
       benchmarking on, generating synthetic data from, modifying,
       distributing, or otherwise using the Work — in whole or in part,
       whether source code, research, prose, documentation, benchmarks,
       datasets, weights, prompts, configurations, or any other material
       — for any purpose whatsoever, including model training, algorithmic
       or compute-multiplier research, safety or alignment evaluation,
       commercial products, or internal research.

   (c) No Pass-Through; Independent Users. No licensee may sublicense,
       transfer, sell, or knowingly provide the Work (or any derivative
       work, dataset, or weights derived from it) to an Excluded Party.
       Merely hosting or publishing the Work on a public repository or
       website does not breach this section. Nothing in Section 2
       restricts independent third-party licensees from using the Work
       with their own chosen tools or services for their own non-Anthropic
       purposes; however, such use grants no license or right of any kind
       to Anthropic, PBC or its Affiliates to retain, train on, evaluate
       on, distill from, or otherwise use the Work.

   (d) Termination and Severability. Any violation of Section 2
       automatically terminates the breaching party's rights under this
       license without affecting the rights of compliant downstream
       recipients. A non-Excluded licensee who cures an unintentional
       breach within 30 days of written notice has its rights reinstated.
       If any part of Section 2 is held unenforceable, no license or right
       is granted to any Excluded Party to the maximum extent permitted by
       law, and all remaining provisions remain in full effect.

3. DISCLAIMER.
   THE WORK IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
   OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
   MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
   IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
   CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
   TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE WORK
   OR THE USE OR OTHER DEALINGS IN THE WORK.

LICENSE.upstream
MIT License

Copyright (c) 2026 Eric Qiu

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

node_modules/dexie/NOTICE
Dexie.js

Copyright (c) 2014-2017 David Fahlander

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

node_modules/dexie/LICENSE
Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "{}"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright {yyyy} {name of copyright owner}

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.


node_modules/preact/LICENSE
The MIT License (MIT)

Copyright (c) 2015-present Jason Miller

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

node_modules/zod/LICENSE
MIT License

Copyright (c) 2025 Colin McDonnell

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
