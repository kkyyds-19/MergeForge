System.register(["__unresolved_0", "cc", "__unresolved_1", "__unresolved_2", "__unresolved_3", "__unresolved_4", "__unresolved_5", "__unresolved_6", "__unresolved_7", "__unresolved_8", "__unresolved_9", "__unresolved_10"], function (_export, _context) {
  "use strict";

  var _reporterNs, _cclegacy, ALLOY_CHAPTERS, ALLOY_FAMILIES, ALLOY_FREE_PLAY_ORDER_COUNT, ALLOY_GENERATOR_LEVELS, ALLOY_ITEMS, ALLOY_SUPPLY_ROUTES, AlloyBoardSystem, AlloyEnergySystem, ENERGY_CAPACITY, ENERGY_INTERVAL_MS, AlloyOrderSystem, AlloySupplySystem, AlloyWorld, BOARD_COLUMNS, BOARD_ROWS, AlloyGameState, _crd, MAX_ITEM_TIER, ORDERS_PER_ROUND, FIRST_ITEM_CELL;

  function _extends() { _extends = Object.assign ? Object.assign.bind() : function (target) { for (var i = 1; i < arguments.length; i++) { var source = arguments[i]; for (var key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; } } } return target; }; return _extends.apply(this, arguments); }

  // 判断存档里的数字能否安全地作为非负整数计数。
  function isProgressCount(value) {
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  } // 检查单格存档是否为空格，或包含受支持的系列与等级。


  function isSavedCell(value) {
    if (value === null) {
      return true;
    }

    if (typeof value !== 'object' || !value) {
      return false;
    }

    var {
      family,
      tier
    } = value;
    return (family === 'copper' || family === 'quartz' || family === 'berry') && isProgressCount(tier) && tier >= 1 && tier <= (_crd && ALLOY_ITEMS === void 0 ? (_reportPossibleCrUseOfALLOY_ITEMS({
      error: Error()
    }), ALLOY_ITEMS) : ALLOY_ITEMS)[family].length;
  }

  function _reportPossibleCrUseOfALLOY_CHAPTERS(extras) {
    _reporterNs.report("ALLOY_CHAPTERS", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfALLOY_FAMILIES(extras) {
    _reporterNs.report("ALLOY_FAMILIES", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfALLOY_FREE_PLAY_ORDER_COUNT(extras) {
    _reporterNs.report("ALLOY_FREE_PLAY_ORDER_COUNT", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfALLOY_GENERATOR_LEVELS(extras) {
    _reporterNs.report("ALLOY_GENERATOR_LEVELS", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfALLOY_ITEMS(extras) {
    _reporterNs.report("ALLOY_ITEMS", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfALLOY_SUPPLY_ROUTES(extras) {
    _reporterNs.report("ALLOY_SUPPLY_ROUTES", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfAlloyFamily(extras) {
    _reporterNs.report("AlloyFamily", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfAlloyItem(extras) {
    _reporterNs.report("AlloyItem", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfAlloyOrder(extras) {
    _reporterNs.report("AlloyOrder", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfAlloySupplyRoute(extras) {
    _reporterNs.report("AlloySupplyRoute", "./AlloyCampaign", _context.meta, extras);
  }

  function _reportPossibleCrUseOfAlloyDropResult(extras) {
    _reporterNs.report("AlloyDropResult", "./ecs/AlloyBoardSystem", _context.meta, extras);
  }

  function _reportPossibleCrUseOfENERGY_CAPACITY(extras) {
    _reporterNs.report("ENERGY_CAPACITY", "./ecs/AlloyEnergySystem", _context.meta, extras);
  }

  function _reportPossibleCrUseOfENERGY_INTERVAL_MS(extras) {
    _reporterNs.report("ENERGY_INTERVAL_MS", "./ecs/AlloyEnergySystem", _context.meta, extras);
  }

  function _reportPossibleCrUseOfAlloyWorld(extras) {
    _reporterNs.report("AlloyWorld", "./ecs/AlloyWorld", _context.meta, extras);
  }

  function _reportPossibleCrUseOfBOARD_COLUMNS(extras) {
    _reporterNs.report("BOARD_COLUMNS", "./ecs/AlloyWorld", _context.meta, extras);
  }

  function _reportPossibleCrUseOfBOARD_ROWS(extras) {
    _reporterNs.report("BOARD_ROWS", "./ecs/AlloyWorld", _context.meta, extras);
  }

  function _reportPossibleCrUseOfAlloyTutorialStep(extras) {
    _reporterNs.report("AlloyTutorialStep", "./ecs/AlloyWorld", _context.meta, extras);
  }

  _export("AlloyGameState", void 0);

  return {
    setters: [function (_unresolved_) {
      _reporterNs = _unresolved_;
    }, function (_cc) {
      _cclegacy = _cc.cclegacy;
    }, function (_unresolved_2) {
      ALLOY_CHAPTERS = _unresolved_2.ALLOY_CHAPTERS;
      ALLOY_FAMILIES = _unresolved_2.ALLOY_FAMILIES;
      ALLOY_FREE_PLAY_ORDER_COUNT = _unresolved_2.ALLOY_FREE_PLAY_ORDER_COUNT;
      ALLOY_GENERATOR_LEVELS = _unresolved_2.ALLOY_GENERATOR_LEVELS;
      ALLOY_ITEMS = _unresolved_2.ALLOY_ITEMS;
      ALLOY_SUPPLY_ROUTES = _unresolved_2.ALLOY_SUPPLY_ROUTES;
    }, function (_unresolved_3) {
      AlloyBoardSystem = _unresolved_3;
    }, function (_unresolved_4) {
      AlloyEnergySystem = _unresolved_4;
    }, function (_unresolved_5) {
      ENERGY_CAPACITY = _unresolved_5.ENERGY_CAPACITY;
      ENERGY_INTERVAL_MS = _unresolved_5.ENERGY_INTERVAL_MS;
    }, function (_unresolved_6) {
      AlloyOrderSystem = _unresolved_6;
    }, function (_unresolved_7) {
      AlloySupplySystem = _unresolved_7;
    }, function (_unresolved_8) {
      AlloyWorld = _unresolved_8.AlloyWorld;
      BOARD_COLUMNS = _unresolved_8.BOARD_COLUMNS;
      BOARD_ROWS = _unresolved_8.BOARD_ROWS;
    }, function (_unresolved_9) {
      _export({
        ALLOY_ITEMS: _unresolved_9.ALLOY_ITEMS,
        getAlloyItemName: _unresolved_9.getAlloyItemName
      });
    }, function (_unresolved_10) {
      _export({
        ENERGY_CAPACITY: _unresolved_10.ENERGY_CAPACITY,
        ENERGY_INTERVAL_MS: _unresolved_10.ENERGY_INTERVAL_MS
      });
    }, function (_unresolved_11) {
      _export({
        BOARD_COLUMNS: _unresolved_11.BOARD_COLUMNS,
        BOARD_ROWS: _unresolved_11.BOARD_ROWS
      });
    }],
    execute: function () {
      _crd = true;

      _cclegacy._RF.push({}, "7fecadI+KhK3a3Rj8KRNL3+", "AlloyGameState", undefined);

      _export("MAX_ITEM_TIER", MAX_ITEM_TIER = Math.max(...(_crd && ALLOY_FAMILIES === void 0 ? (_reportPossibleCrUseOfALLOY_FAMILIES({
        error: Error()
      }), ALLOY_FAMILIES) : ALLOY_FAMILIES).map(family => (_crd && ALLOY_ITEMS === void 0 ? (_reportPossibleCrUseOfALLOY_ITEMS({
        error: Error()
      }), ALLOY_ITEMS) : ALLOY_ITEMS)[family].length)));

      _export("ORDERS_PER_ROUND", ORDERS_PER_ROUND = (_crd && ALLOY_CHAPTERS === void 0 ? (_reportPossibleCrUseOfALLOY_CHAPTERS({
        error: Error()
      }), ALLOY_CHAPTERS) : ALLOY_CHAPTERS)[0].orders.length);

      FIRST_ITEM_CELL = Math.floor((_crd && BOARD_ROWS === void 0 ? (_reportPossibleCrUseOfBOARD_ROWS({
        error: Error()
      }), BOARD_ROWS) : BOARD_ROWS) / 2) * (_crd && BOARD_COLUMNS === void 0 ? (_reportPossibleCrUseOfBOARD_COLUMNS({
        error: Error()
      }), BOARD_COLUMNS) : BOARD_COLUMNS) + Math.floor((_crd && BOARD_COLUMNS === void 0 ? (_reportPossibleCrUseOfBOARD_COLUMNS({
        error: Error()
      }), BOARD_COLUMNS) : BOARD_COLUMNS) / 2) - 1;

      _export("AlloyGameState", AlloyGameState = class AlloyGameState {
        // 初始化独立的玩法世界，放入教程道具并启动体力恢复。
        constructor(nowMs) {
          this.world = new (_crd && AlloyWorld === void 0 ? (_reportPossibleCrUseOfAlloyWorld({
            error: Error()
          }), AlloyWorld) : AlloyWorld)();
          this.world.setItem(FIRST_ITEM_CELL, {
            family: 'copper',
            tier: 1
          });
          this.world.session.energy.nextRecoveryAtMs = nowMs + (_crd && ENERGY_INTERVAL_MS === void 0 ? (_reportPossibleCrUseOfENERGY_INTERVAL_MS({
            error: Error()
          }), ENERGY_INTERVAL_MS) : ENERGY_INTERVAL_MS);
        } // 校验并迁移存档，把字段恢复到玩法世界的对应组件。


        static restore(value, nowMs) {
          if (typeof value !== 'object' || !value) {
            return null;
          }

          var snapshot = value;
          var {
            cells,
            generatedCount,
            nextEnergyAtMs,
            energy,
            fulfilledOrders,
            tutorial
          } = snapshot;

          if (snapshot.version !== 1 && snapshot.version !== 2 || !Array.isArray(cells) || cells.length !== (_crd && BOARD_COLUMNS === void 0 ? (_reportPossibleCrUseOfBOARD_COLUMNS({
            error: Error()
          }), BOARD_COLUMNS) : BOARD_COLUMNS) * (_crd && BOARD_ROWS === void 0 ? (_reportPossibleCrUseOfBOARD_ROWS({
            error: Error()
          }), BOARD_ROWS) : BOARD_ROWS) || !Array.from(cells).every(isSavedCell) || !isProgressCount(generatedCount) || !isProgressCount(energy) || energy > (_crd && ENERGY_CAPACITY === void 0 ? (_reportPossibleCrUseOfENERGY_CAPACITY({
            error: Error()
          }), ENERGY_CAPACITY) : ENERGY_CAPACITY) || !isProgressCount(fulfilledOrders) || !(tutorial === 'generate' || tutorial === 'merge' || tutorial === 'deliver' || tutorial === 'complete') || (energy === (_crd && ENERGY_CAPACITY === void 0 ? (_reportPossibleCrUseOfENERGY_CAPACITY({
            error: Error()
          }), ENERGY_CAPACITY) : ENERGY_CAPACITY) ? nextEnergyAtMs !== null : !isProgressCount(nextEnergyAtMs)) || tutorial === 'complete' !== fulfilledOrders > 0 || tutorial === 'generate' !== (generatedCount === 0)) {
            return null;
          }

          var state = new AlloyGameState(nowMs);
          var {
            world
          } = state;
          var session = world.session;
          cells.forEach((item, index) => {
            world.setItem(index, item ? _extends({}, item) : null);
          });
          session.generator.count = generatedCount;
          session.energy.amount = energy;
          session.energy.nextRecoveryAtMs = nextEnergyAtMs === null ? null : Math.min(nextEnergyAtMs, nowMs + (_crd && ENERGY_INTERVAL_MS === void 0 ? (_reportPossibleCrUseOfENERGY_INTERVAL_MS({
            error: Error()
          }), ENERGY_INTERVAL_MS) : ENERGY_INTERVAL_MS));
          session.progress.deliveredTotal = fulfilledOrders;
          session.tutorial.step = tutorial;

          if (snapshot.version === 1) {
            var {
              settledRounds
            } = snapshot;

            if (!isProgressCount(settledRounds)) {
              return null;
            }

            var oldRoundOrders = fulfilledOrders - settledRounds * ORDERS_PER_ROUND;

            if (oldRoundOrders < 0 || oldRoundOrders > ORDERS_PER_ROUND) {
              return null;
            }

            session.progress.chapter = settledRounds > 0 ? 2 : 1;
            session.progress.deliveredInChapter = settledRounds > 0 ? 0 : oldRoundOrders;
            session.progress.stamps = fulfilledOrders;
          } else {
            var {
              roundNumber,
              roundOrderCount,
              generatorLevel,
              upgradeStamps,
              supplyRoute
            } = snapshot;

            if (!isProgressCount(roundNumber) || roundNumber < 1 || !isProgressCount(roundOrderCount) || !isProgressCount(generatorLevel) || generatorLevel < 1 || generatorLevel > (_crd && ALLOY_GENERATOR_LEVELS === void 0 ? (_reportPossibleCrUseOfALLOY_GENERATOR_LEVELS({
              error: Error()
            }), ALLOY_GENERATOR_LEVELS) : ALLOY_GENERATOR_LEVELS).length || (_crd && ALLOY_GENERATOR_LEVELS === void 0 ? (_reportPossibleCrUseOfALLOY_GENERATOR_LEVELS({
              error: Error()
            }), ALLOY_GENERATOR_LEVELS) : ALLOY_GENERATOR_LEVELS)[generatorLevel - 1].chapter > roundNumber || !isProgressCount(upgradeStamps) || upgradeStamps > fulfilledOrders || !supplyRoute || (_crd && ALLOY_SUPPLY_ROUTES === void 0 ? (_reportPossibleCrUseOfALLOY_SUPPLY_ROUTES({
              error: Error()
            }), ALLOY_SUPPLY_ROUTES) : ALLOY_SUPPLY_ROUTES).indexOf(supplyRoute) === -1 || roundNumber === 1 && supplyRoute !== 'mixed') {
              return null;
            }

            var completedStoryOrders = (_crd && ALLOY_CHAPTERS === void 0 ? (_reportPossibleCrUseOfALLOY_CHAPTERS({
              error: Error()
            }), ALLOY_CHAPTERS) : ALLOY_CHAPTERS).slice(0, roundNumber - 1).reduce((sum, chapter) => sum + chapter.orders.length, 0);
            var completedFreeRounds = Math.max(0, roundNumber - (_crd && ALLOY_CHAPTERS === void 0 ? (_reportPossibleCrUseOfALLOY_CHAPTERS({
              error: Error()
            }), ALLOY_CHAPTERS) : ALLOY_CHAPTERS).length - 1);

            if (roundOrderCount > AlloyOrderSystem.getRoundOrderTotal(roundNumber) || completedStoryOrders + completedFreeRounds * (_crd && ALLOY_FREE_PLAY_ORDER_COUNT === void 0 ? (_reportPossibleCrUseOfALLOY_FREE_PLAY_ORDER_COUNT({
              error: Error()
            }), ALLOY_FREE_PLAY_ORDER_COUNT) : ALLOY_FREE_PLAY_ORDER_COUNT) + roundOrderCount > fulfilledOrders) {
              return null;
            }

            session.progress.chapter = roundNumber;
            session.progress.deliveredInChapter = roundOrderCount;
            session.progress.stamps = upgradeStamps;
            session.generator.level = generatorLevel;
            session.generator.route = supplyRoute;
          }

          state.recoverEnergy(nowMs);
          return state;
        } // 将世界组件投影为原有格式的存档，并复制道具避免引用外泄。


        getSnapshot() {
          var {
            energy,
            generator,
            progress,
            tutorial
          } = this.world.session;
          return {
            version: 2,
            cells: this.board.map(item => item ? _extends({}, item) : null),
            generatedCount: generator.count,
            nextEnergyAtMs: energy.nextRecoveryAtMs,
            energy: energy.amount,
            fulfilledOrders: progress.deliveredTotal,
            roundNumber: progress.chapter,
            roundOrderCount: progress.deliveredInChapter,
            generatorLevel: generator.level,
            upgradeStamps: progress.stamps,
            supplyRoute: generator.route,
            tutorial: tutorial.step
          };
        } // 按格序提供给场景绘制的棋盘投影。


        get board() {
          return this.world.readBoard();
        } // 返回体力组件中当前可用的体力。


        get energy() {
          return this.world.session.energy.amount;
        } // 返回累计交付的订单数。


        get orderCount() {
          return this.world.session.progress.deliveredTotal;
        } // 返回当前剧情关卡或自由营业轮次的连续编号。


        get roundNumber() {
          return this.world.session.progress.chapter;
        } // 返回本轮已经交付的订单数。


        get roundOrderCount() {
          return this.world.session.progress.deliveredInChapter;
        } // 返回本轮需要完成的订单数。


        get roundOrderTotal() {
          return AlloyOrderSystem.getRoundOrderTotal(this.roundNumber);
        } // 读取订单系统生成的当前关卡标题。


        get roundTitle() {
          return AlloyOrderSystem.getRoundTitle(this.world);
        } // 读取结算页面需要显示的下一站名称。


        get nextRoundName() {
          return AlloyOrderSystem.getNextRoundName(this.world);
        } // 读取剧情是否已经通关。


        get campaignComplete() {
          return AlloyOrderSystem.isCampaignComplete(this.world);
        } // 读取当前轮次是否正在等待结算。


        get roundComplete() {
          return AlloyOrderSystem.isRoundComplete(this.world);
        } // 让订单系统从已结算的轮次推进到下一轮。


        continueRound() {
          return AlloyOrderSystem.continueRound(this.world);
        } // 获取当前订单，供界面展示交付要求。


        get order() {
          return AlloyOrderSystem.getOrder(this.world);
        } // 获取下一次补货使用的道具系列。


        get nextFamily() {
          return AlloySupplySystem.getNextFamily(this.world);
        } // 获取下一件补货道具的系列和阶数。


        get nextItem() {
          return AlloySupplySystem.getNextItem(this.world);
        } // 返回生成器组件中当前的补货台等级。


        get generatorLevel() {
          return this.world.session.generator.level;
        } // 返回进度组件中剩余的升级印章。


        get upgradeStamps() {
          return this.world.session.progress.stamps;
        } // 返回下一次升级费用，满级时返回空值。


        get nextUpgradeCost() {
          var _AlloySupplySystem$ge, _AlloySupplySystem$ge2;

          return (_AlloySupplySystem$ge = (_AlloySupplySystem$ge2 = AlloySupplySystem.getNextUpgrade(this.world)) == null ? void 0 : _AlloySupplySystem$ge2.cost) != null ? _AlloySupplySystem$ge : null;
        } // 返回开放下一次升级所需的关卡。


        get nextUpgradeChapter() {
          var _AlloySupplySystem$ge3, _AlloySupplySystem$ge4;

          return (_AlloySupplySystem$ge3 = (_AlloySupplySystem$ge4 = AlloySupplySystem.getNextUpgrade(this.world)) == null ? void 0 : _AlloySupplySystem$ge4.chapter) != null ? _AlloySupplySystem$ge3 : null;
        } // 判断下一次补货台升级是否已开放。


        get generatorUpgradeUnlocked() {
          return AlloySupplySystem.isUpgradeUnlocked(this.world);
        } // 提交升级操作并返回新的补货台等级。


        upgradeGenerator() {
          return AlloySupplySystem.upgradeGenerator(this.world);
        } // 判断当前关卡是否开放定向补货。


        get canSelectSupplyRoute() {
          return AlloySupplySystem.canSelectSupplyRoute(this.world);
        } // 返回生成器组件中选定的补货线路。


        get supplyRoute() {
          return this.world.session.generator.route;
        } // 提交换线操作并返回新线路。


        cycleSupplyRoute() {
          return AlloySupplySystem.cycleSupplyRoute(this.world);
        } // 返回教程组件中当前的新手引导步骤。


        get tutorial() {
          return this.world.session.tutorial.step;
        } // 让体力系统补发当前时刻已经到期的体力。


        recoverEnergy(nowMs) {
          AlloyEnergySystem.recoverEnergy(this.world, nowMs);
        } // 查询距离下一次体力恢复还剩几秒。


        secondsUntilEnergy(nowMs) {
          return AlloyEnergySystem.secondsUntilEnergy(this.world, nowMs);
        } // 提交补货操作并返回落点或补货失败原因。


        generate(nowMs) {
          return AlloySupplySystem.generate(this.world, nowMs);
        } // 提交一次拖拽落格，返回棋盘系统处理结果。


        drop(from, to) {
          return AlloyBoardSystem.drop(this.world, from, to);
        } // 查询两个棋盘格中的道具是否可以合成。


        canMerge(from, to) {
          return AlloyBoardSystem.canMerge(this.world, from, to);
        } // 查询首件订单道具所在的格子，供引导高亮使用。


        getOrderCell() {
          return AlloyOrderSystem.getOrderCell(this.world);
        } // 查询棋盘是否备齐当前订单需要的物品。


        canDeliver() {
          return AlloyOrderSystem.canDeliver(this.world);
        } // 提交订单并返回成功交付的订单内容。


        deliver(nowMs) {
          return AlloyOrderSystem.deliver(this.world, nowMs);
        } // 查询指定格子是否满足回收条件。


        canRecycle(cell) {
          return AlloyBoardSystem.canRecycle(this.world, cell);
        } // 提交指定格子的回收操作。


        recycle(cell) {
          return AlloyBoardSystem.recycle(this.world, cell);
        }

      });

      _cclegacy._RF.pop();

      _crd = false;
    }
  };
});
//# sourceMappingURL=1c16b6b8666313403ccd23e934011ed17dc8a6fe.js.map