type SessionDriverFactory = () => {
  getItem: (key: string) => Promise<unknown>;
  setItem: (key: string, value: unknown) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const driver: SessionDriverFactory = () => ({
  async getItem() {
    return undefined;
  },
  async setItem() {
    return undefined;
  },
  async removeItem() {
    return undefined;
  }
});

export default driver;
