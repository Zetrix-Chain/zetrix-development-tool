const {expect} = require("chai");
const Chain = require("../mock/chain.js");
const loader = require("../utils/loader");

// Regression test: pause and unpause in the pausable template are restricted to the issuer.

const ISSUER = 'ZTX3PvxmoPfASRGCgvCi2ZtEp6spFxmoSxNLP';
const ATTACKER = 'ZTX3PSwUt4KT8wQFXA7CygQDFaxLpQfWTScHh';

let main, init;

const as = (sender, method, params) => {
    Chain.msg.sender = sender;
    return main(JSON.stringify({method: method, params: params || {}}));
};

describe('ZTP20 pausable template security', function () {
    this.timeout(30000);

    before(async function () {
        const module = await loader('./contracts/', 'specs/ztp20/ztp20-pausable-spec.js');
        main = module.default.main;
        init = module.default.init;

        Chain.msg.sender = ISSUER;
        init();
    });

    it('rejects pause from a non-issuer', () => {
        expect(() => as(ATTACKER, 'pause')).to.throw('Only contract owner can perform this action.');
    });

    it('issuer can pause, which blocks mint', () => {
        as(ISSUER, 'pause');
        expect(() => as(ISSUER, 'mint', {account: ISSUER, value: '10'})).to.throw('Enforce paused');
    });

    it('rejects unpause from a non-issuer', () => {
        expect(() => as(ATTACKER, 'unpause')).to.throw('Only contract owner can perform this action.');
    });

    it('issuer can unpause, which allows mint again', () => {
        as(ISSUER, 'unpause');
        as(ISSUER, 'mint', {account: ISSUER, value: '10'});
    });
});
