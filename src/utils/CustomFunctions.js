import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import isBetween from "dayjs/plugin/isBetween";
import localizedFormat from "dayjs/plugin/localizedFormat";
dayjs.extend(customParseFormat);
dayjs.extend(isSameOrBefore);
dayjs.extend(isBetween);
dayjs.extend(localizedFormat);
import { currentDate, nextday, today } from "./formatedDays";
import { t } from "i18next";
import {
  getCurrentModuleId,
  getCurrentModuleType,
} from "helper-functions/getCurrentModuleType";
import { store } from "redux/store";
import { getDiscountedAmount } from "helper-functions/CardHelpers";
import toast from "react-hot-toast";
import { cod_exceeds_message } from "./toasterMessages";

export const getNumberWithConvertedDecimalPoint = (
  amount,
  digitAfterDecimalPoint
) => {
  if (amount == null || amount === "") return "0";
  const num = Number(amount);
  if (isNaN(num)) return "0";
  const decimals = Number.parseInt(digitAfterDecimalPoint, 10);
  return num.toFixed(isNaN(decimals) ? 2 : decimals);
};

export const isAvailable = (start, end) => {
  const startTime = dayjs(start, "HH:mm:ss");
  let endTime = dayjs(end, "HH:mm:ss");
  let currentTime = dayjs();
  // Schedule crosses midnight (e.g. 12:12 PM → 12:12 AM next day)
  if (endTime.isSameOrBefore(startTime)) {
    endTime = endTime.add(1, "day");
    if (currentTime.isBefore(startTime)) {
      currentTime = currentTime.add(1, "day");
    }
  }
  return currentTime.isBetween(startTime, endTime, null, "[)");
};

export const handleTotalAmountWithAddons = (
  mainTotalAmount,
  selectedAddOns
) => {
  console.log({mainTotalAmount, selectedAddOns});
  
  if (selectedAddOns?.length > 0) {
    let selectedAddonsTotalPrice = 0;
    selectedAddOns?.forEach(
      (item) => (selectedAddonsTotalPrice += item?.price * item?.quantity)
    );
    return mainTotalAmount  ;
   
    
  } else {
    return mainTotalAmount;
  }
};
export const newHandleTotalAmountWithAddons = (
  mainTotalAmount,
  selectedAddOns
) => {
  console.log({mainTotalAmount, selectedAddOns});
  
  if (selectedAddOns?.length > 0) {
    let selectedAddonsTotalPrice = 0;
    selectedAddOns?.forEach(
      (item) => (selectedAddonsTotalPrice += item?.price * item?.quantity)
    );
    return mainTotalAmount + selectedAddonsTotalPrice  ;

  } else {
    return mainTotalAmount;
  }
};

export const getDateFormat = (date) => {
  return dayjs(date).format("LL");
};

export const getDateFormatAnotherWay = (date) => {
  return dayjs(date).format("ll");
};

export const getIndexFromArrayByComparision = (arrayOfObjects, object) => {
  return arrayOfObjects.findIndex(
    (item) =>
      JSON.stringify(item.food_variations) ===
        JSON.stringify(object.food_variations) && item.id === object.id
  );
};

export const calculateItemBasePrice = (item, selectedOptions) => {
  let basePrice = item?.price;
  if (selectedOptions?.length > 0) {
    selectedOptions?.forEach((option) => {
      if (option.isSelected === true) {
        basePrice += Number.parseInt(option?.optionPrice);
      }
    });
  }
  return basePrice;
  // if(item)
};

export const FormatedDateWithTime = (date) => {
  let dateString = dayjs(date).format("YYYY-MM-DD hh:mm a");
  return dateString;
};

export const onlyTimeFormat = (date) => {
  let timeString = dayjs(date, "YYYY-MM-DD hh:mm a").format("hh:mm");
  return timeString;
};

export const getDayNumber = (day) => {
  switch (day) {
    case "Sunday": {
      return 0;
    }
    case "Monday": {
      return 1;
    }
    case "Tuesday": {
      return 2;
    }
    case "Wednesday": {
      return 3;
    }
    case "Thursday": {
      return 4;
    }
    case "Friday": {
      return 5;
    }
    case "Saturday": {
      return 6;
    }
  }
};

const handleVariationValuesSum = (productVariations) => {
  let sum = 0;
  if (productVariations.length > 0) {
    productVariations?.forEach((pVal) => {
      pVal?.values?.forEach((cVal) => {
        if (cVal?.isSelected) {
          sum += Number.parseInt(cVal?.optionPrice);
        }
      });
    });
  }
  return sum;
};

const handleValuesSum = (productVariations) => {
  let sum = 0;
  if (productVariations.length > 0) {
    productVariations?.forEach((pVal) => (sum += Number.parseInt(pVal.price)));
  }
  return sum;
};

export const handleProductValueWithOutDiscount = (product) => {
  let productPrice = product?.price;
  if (getCurrentModuleType() === "food") {
    if (product?.food_variations?.length > 0) {
      productPrice += handleVariationValuesSum(product?.food_variations);
      return productPrice;
    } else {
      return productPrice;
    }
  } else {
    if (
      product?.variations?.length > 0 &&
      product?.selectedOption?.length > 0
    ) {
      if (product?.selectedOption?.length > 0) {
        productPrice = product?.selectedOption?.[0]?.price;
        return productPrice;
      }
    } else {
      productPrice = product.price;
      return productPrice;
    }
  }
};

export const selectedAddonsTotal = (addOns) => {
  if (addOns?.length > 0) {
    let vv = addOns?.reduce(
      (total, addOn) => addOn.price * addOn.quantity + total,
      0
    );

    return vv;
  } else {
    return 0;
  }
};

const handleValueWithOutDiscount = (product) => {
  let productPrice = product.price;
  if (product.selectedOption.length > 0) {
    productPrice = handleValuesSum(product.selectedOption);
    return productPrice;
  } else {
    return productPrice;
  }
};

export const handlePurchasedAmount = (cartList) => {
  if (getCurrentModuleType() === "food") {
    return cartList.reduce(
      (total, product) =>
        (product.food_variations.length > 0
          ? handleProductValueWithOutDiscount(product)
          : product.price) *
          product.quantity +
        selectedAddonsTotal(product.selectedAddons) +
        total,
      0
    );
  } else {
    return cartList.reduce(
      (total, product) =>
        (product?.selectedOption?.length > 0
          ? handleValueWithOutDiscount(product)
          : product.price) *
          product.quantity +
        total,
      0
    );
  }
};

export const getCouponDiscount = (couponDiscount, storeData, cartList) => {
  if (couponDiscount) {
    let purchasedAmount = handlePurchasedAmount(cartList);
    if (purchasedAmount >= couponDiscount.min_purchase) {
      switch (couponDiscount.coupon_type) {
        case "zone_wise":
          let zoneId = JSON.parse(localStorage.getItem("zoneid"));
          if (
            Number.parseInt(zoneId[0]) ===
            Number.parseInt(couponDiscount.zoneId[0])
          ) {
            if (couponDiscount && couponDiscount.discount_type === "amount") {
              if (couponDiscount.max_discount === 0) {
                return couponDiscount.discount;
              } else {
                return couponDiscount.discount;
              }
            } else {
              let percentageWiseDis =
                (purchasedAmount - getProductDiscount(cartList, storeData)) *
                (couponDiscount.discount / 100);
              if (couponDiscount.max_discount === 0) {
                return percentageWiseDis;
              } else {
                if (percentageWiseDis >= couponDiscount.max_discount) {
                  return couponDiscount.max_discount;
                } else {
                  return percentageWiseDis;
                }
              }
            }
          } else {
            return 0;
          }
          break;
        case "store_wise":
          let storeId = JSON.parse(couponDiscount.data);
          if (Number.parseInt(storeId[0]) === storeData?.id) {
            if (couponDiscount && couponDiscount.discount_type === "amount") {
              if (couponDiscount.max_discount === 0) {
                return couponDiscount.discount;
              } else {
              }
            } else {
              let percentageWiseDis =
                (purchasedAmount - getProductDiscount(cartList, storeData)) *
                (couponDiscount.discount / 100);
              if (couponDiscount.max_discount === 0) {
                return percentageWiseDis;
              } else {
                if (percentageWiseDis >= couponDiscount.max_discount) {
                  return couponDiscount.max_discount;
                } else {
                  return percentageWiseDis;
                }
              }
            }
          } else {
            return 0;
          }
          break;
        case "free_delivery":
          return 0;
        case "pro_customer":
        case "default":
        // Fall through to the default handler so any other coupon_type
        // ("first_order", "loyal_customer", etc.) also gets the standard
        // amount/percent discount applied — previously they returned
        // undefined and the UI showed nothing.
        default:
          if (couponDiscount && couponDiscount.discount_type === "amount") {
            if (couponDiscount.max_discount === 0) {
              return couponDiscount.discount;
            } else {
              return couponDiscount.discount;
            }
          } else if (couponDiscount?.discount_type === "percent") {
            let percentageWiseDis =
              (purchasedAmount - getProductDiscount(cartList, storeData)) *
              (couponDiscount.discount / 100);
            if (couponDiscount.max_discount === 0) {
              return percentageWiseDis;
            } else {
              if (percentageWiseDis >= couponDiscount.max_discount) {
                return couponDiscount.max_discount;
              } else {
                return percentageWiseDis;
              }
            }
          }
          return 0;
      }
    } else {
      return 0;
    }
  }
};

export const getTaxableTotalPrice = (
  items,
  couponDiscount,
  storeData,
  referDiscount
) => {
  let tax = storeData?.tax || 0;
  let total =
    handlePurchasedAmount(items) -
    getProductDiscount(items, storeData) -
    (couponDiscount ? getCouponDiscount(couponDiscount, storeData, items) : 0) -
    (referDiscount ? referDiscount : 0);

  if (store?.getState?.()?.configData?.configData?.tax_included === 1) {
    return (total * tax) / (100 + tax);
  } else {
    return (total * tax) / 100;
  }
};

const handleTotalDiscountBasedOnModules = (
  items,
  restaurentDiscount,
  resDisType
) => {
  if (getCurrentModuleType() === "food") {
    return items.reduce(
      (total, product) =>
        (product.food_variations.length > 0
          ? handleProductValueWithOutDiscount(product) -
            getConvertDiscount(
              restaurentDiscount,
              resDisType,
              handleProductValueWithOutDiscount(product),
              product.store_discount
            )
          : product.price -
            getConvertDiscount(
              restaurentDiscount,
              resDisType,
              product.price,
              product.store_discount,
              product.flash_sale
            )) *
          product.quantity +
        total,
      0
    );
  } else {
    return items.reduce(
      (total, product) =>
        (product?.selectedOption?.length > 0
          ? handleValueWithOutDiscount(product) -
            getConvertDiscount(
              restaurentDiscount,
              resDisType,
              handleValueWithOutDiscount(product),
              product.store_discount
            )
          : product.price -
            getConvertDiscount(
              restaurentDiscount,
              resDisType,
              product.price,
              product.store_discount
            )) *
          product.quantity +
        total,
      0
    );
  }
};

const handleProductWiseDiscount = (items) => {
  let totalDiscount = 0;
  items?.forEach((item) => {
    if (item.discount > 0) {
      if (item.discount_type === "amount") {
        totalDiscount += item?.discount * item.quantity;
      } else {
        let a =
          handleProductValueWithOutDiscount(item) -
          getConvertDiscountNew(
            item.discount,
            item.discount_type,
            handleProductValueWithOutDiscount(item),
            item.store_discount
          );
        totalDiscount += a * item.quantity;
      }
    } else {
      totalDiscount += item.discount;
    }
  });
  return totalDiscount;
};

export const getProductDiscount = (items, storeData, diffDiscount) => {
  const productWiseDiscount = handleProductWiseDiscount(items);
  if (storeData?.discount) {
    const endDate = storeData?.discount?.end_date;
    const endTime = storeData?.discount?.end_time;
    const combinedEndDateTime = dayjs(
      `${endDate} ${endTime}`,
      "YYYY-MM-DD HH:mm:ss"
    );
    const currentDateTime = dayjs();

    // Check if the store discount is still valid
    if (combinedEndDateTime.isAfter(currentDateTime)) {
      // console.log("Store discount is available");
      const {
        discount: restaurentDiscount,
        discount_type: resDisType,
        min_purchase: restaurentMinimumPurchase,
        max_discount: restaurentMaxDiscount,
      } = storeData.discount;

      // Calculate shop-level total discount
      const totalDiscount = handleTotalDiscountBasedOnModules(
        items,
        restaurentDiscount,
        resDisType
      );

      // Calculate total purchased amount
      const purchasedAmount = items.reduce((total, product) => {
        const basePrice =
          product?.food_variations?.length > 0
            ? handleProductValueWithOutDiscount(product)
            : product?.selectedOption?.length > 0
            ? product?.price +
              (product?.selectedOption?.reduce?.(
                (sum, opt) => sum + (opt?.price || 0),
                0
              ) || 0)
            : product?.price;

        const addonPrice =
          product?.selectedAddons?.length > 0
            ? product.selectedAddons.reduce(
                (addonTotal, addOn) =>
                  addonTotal + addOn.price * addOn.quantity,
                0
              )
            : 0;

        return total + (basePrice + addonPrice) * product.quantity;
      }, 0);
      // If eligible for store discount, calculate the final applicable discount
      if (purchasedAmount >= restaurentMinimumPurchase) {
        const applicableStoreDiscount = Math.min(
          totalDiscount,
          restaurentMaxDiscount
        );
        if (diffDiscount) {
          diffDiscount.value = applicableStoreDiscount - productWiseDiscount;
        }

        // ✅ Return the higher discount: store vs product
        return Math.max(applicableStoreDiscount, productWiseDiscount);
      }
    }
  }

  // Return product-wise discount if no valid store-wide discount
  return productWiseDiscount;
};

export const getConvertDiscount = (dis, disType, price, restaurantDiscount) => {
  if (restaurantDiscount === 0) {
    if (dis !== 0) {
      if (disType === "amount") {
        price = price - dis;
      } else if (disType === "percent") {
        price = price - (dis / 100) * price;
      }
    }
    return price;
  } else {
    return price - (price * restaurantDiscount) / 100;
  }
};
export const getConvertDiscountNew = (
  dis,
  disType,
  price,
  restaurantDiscount
) => {
  if (dis !== 0) {
    if (disType === "amount") {
      price = price - dis;
    } else if (disType === "percent") {
      price = price - (dis / 100) * price;
    }
  }
  return price;
};

export const getFinalTotalPrice = (
  items,
  couponDiscount,
  taxAmount,
  storeData
) => {
  let totalPrice = 0;
  if (items?.length > 0) {
    items.map((item) => {
      totalPrice +=
        item.price * item.quantity -
        getProductDiscount(items, storeData) +
        taxAmount;
    });
    if (couponDiscount && couponDiscount?.discount)
      return totalPrice - getCouponDiscount(couponDiscount, storeData, items);
    return totalPrice;
  }
  return totalPrice;
};

export const currentTime = dayjs(currentDate).format("HH:mm");

function recursive(start, end, close, list, schedule_order_slot_duration, day) {
  const checkedEnd = dayjs(end, "HH:mm").subtract(1, "minutes");
  const date =
    getDayNumber(today) === day
      ? dayjs(currentDate).format("YYYY-MM-DD")
      : nextday;
  if (
    end.isBefore(close) ||
    dayjs(end).format("HH:mm") === dayjs(close).format("HH:mm") ||
    dayjs(checkedEnd).format("HH:mm") === dayjs(close).format("HH:mm")
  ) {
    let label = "";
    if (
      currentTime > dayjs(start).format("HH:mm") &&
      currentTime < dayjs(end).format("HH:mm")
    ) {
      label = t("Now");
    } else {
      label = `${dayjs(start).format("HH:mm")} - ${dayjs(checkedEnd).format(
        "HH:mm"
      )}`;
    }
    if (
      (currentTime < dayjs(end).format("HH:mm") &&
        getDayNumber(today) === day) ||
      (currentTime > dayjs(end).format("HH:mm") && getDayNumber(today) !== day)
    ) {
      list.push({
        label: label,
        start: dayjs(start).format("HH:mm"),
        end:
          dayjs(checkedEnd).format("HH:mm") === dayjs(close).format("HH:mm")
            ? dayjs(checkedEnd).format("HH:mm")
            : dayjs(end).format("HH:mm"),
        value:
          dayjs(checkedEnd).format("HH:mm") === dayjs(close).format("HH:mm")
            ? `${date} ${dayjs(checkedEnd).format("HH:mm")}`
            : `${date} ${dayjs(end).format("HH:mm")}`,
      });
    }

    recursive(
      end,
      dayjs(end, "HH:mm").add(schedule_order_slot_duration, "minutes"),
      close,
      list,
      schedule_order_slot_duration,
      day
    );
  } else {
    return list;
  }
}

export const getAllSchedule = (
  day,
  schedules,
  schedule_order_slot_duration
) => {
  let list = [];
  if (schedules && schedules.length > 0) {
    const days = schedules.filter((s) => s.day === day);
    for (let index = 0; index < days.length; index++) {
      let close = dayjs(days[index].closing_time, "HH:mm");
      let start = dayjs(days[index].opening_time, "HH:mm");
      let end = dayjs(start, "HH:mm").add(
        schedule_order_slot_duration,
        "minutes"
      );
      recursive(start, end, close, list, schedule_order_slot_duration, day);
    }
  }
  return list;
};

function degreesToRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function radians(degrees) {
  return degrees * (Math.PI / 180);
}

const degrees = (doubleRadiance) => {
  return doubleRadiance * (180 / Math.PI);
};

const toRadians = (degree) => {
  return (degree * Math.PI) / 180;
};

function distanceInKmBetweenEarthCoordinates(lat1, lon1, lat2, lon2) {
  const earthRadius = 6378137.0;
  const startLatitude = lat1;
  const endLatitude = lat2;
  const startLongitude = lon1;
  const endLongitude = lon2;
  const dLat = toRadians(endLatitude - startLatitude);
  const dLon = toRadians(endLongitude - startLongitude);

  const a =
    Math.pow(Math.sin(dLat / 2), 2) +
    Math.pow(Math.sin(dLon / 2), 2) *
      Math.cos(toRadians(startLatitude)) *
      Math.cos(toRadians(endLatitude));
  const c = 2 * Math.asin(Math.sqrt(a));

  return earthRadius * c;
}

export const handleDistance = (distance, origin, destination) => {
  if (typeof distance?.distanceMeters === "number") {
    return Number(distance?.distanceMeters) / 1000;
  } else if (
    distance?.status === "ZERO_RESULTS" ||
    (Array.isArray(distance) && distance.length === 0)
  ) {
    return (
      distanceInKmBetweenEarthCoordinates(
        origin?.latitude || origin?.lat,
        origin?.longitude || origin?.lng,
        destination?.lat || destination?.latitude,
        destination?.lng || destination?.longitude
      ) / 1000
    );
  } else {
    return 0;
  }
};

export const cartItemsTotalAmount = (cartList) => {
  console.log({cartList});
  
  let totalAmount = 0;
  if (cartList?.length > 0) {
    cartList?.forEach((item) => {
      totalAmount += handleTotalAmountWithAddons(
        getDiscountedAmount(
          item?.totalPrice,
          item?.discount,
          item?.discount_type,
          item?.store_discount,
          item?.quantity
        ),
        item?.selectedAddons
      );
    });
  }
  console.log({totalAmount});
  
  return totalAmount;
};
export const newCartItemsTotalAmount = (cartList) => {
  console.log({cartList});
  
  let totalAmount = 0;
  if (cartList?.length > 0) {
    cartList?.forEach((item) => {
      totalAmount += newHandleTotalAmountWithAddons(
        getDiscountedAmount(
          item?.totalPrice,
          item?.discount,
          item?.discount_type,
          item?.store_discount,
          item?.quantity
        ),
        item?.selectedAddons
      );
    });
  }
  console.log({totalAmount});
  
  return totalAmount;
};

export const getInfoFromZoneData = (zoneData) => {
  let chargeInfo;
  const zones =
    zoneData?.data?.zone_data ??
    zoneData?.zone_data ??
    (Array.isArray(zoneData) ? zoneData : null);

  const curModuleType = getCurrentModuleType();
  const curModuleId = getCurrentModuleId();

  if (Array.isArray(zones) && zones.length > 0) {
    zones.forEach((item) => {
      if (item?.modules?.length > 0) {
        item.modules.forEach((moduleItem) => {
          if (
            moduleItem?.module_type === curModuleType &&
            (String(moduleItem?.id) === String(curModuleId) || !curModuleId)
          ) {
            chargeInfo = {
              ...moduleItem,
              increased_delivery_fee_status:
                item?.increased_delivery_fee_status,
              increased_delivery_fee: item?.increased_delivery_fee,
            };
          }
        });
      }
    });
  }
  return chargeInfo;
};

export let bad_weather_fees = 0;

export const getDeliveryFeeByBadWeather = (charge, surgePrice) => {
  const totalCharge = charge;

  if (Number(surgePrice?.price) > 0) {
    if (surgePrice?.price_type === "percent") {
      const tempValue = totalCharge * (Number(surgePrice?.price) / 100);
      bad_weather_fees = tempValue;
      return totalCharge + tempValue;
    } else {
      bad_weather_fees = Number(surgePrice?.price);
      return totalCharge + Number(surgePrice?.price);
    }
  } else {
    return totalCharge;
  }
};

export const getDeliveryFees = (
  storeData,
  configData,
  cartList,
  distance,
  couponDiscount,
  couponType,
  orderType,
  zoneData,
  origin,
  destination,
  extraCharge,
  surgePrice
) => {
  if (orderType !== "delivery" && orderType !== "schedule_order") {
    return 0;
  }
  if (typeof window !== "undefined") {
    try {
      const storedCharge = window.localStorage.getItem("areaDeliveryCharge");
      if (storedCharge !== null && storedCharge !== "" && !isNaN(Number(storedCharge)) && Number(storedCharge) > 0) {
        return Number(storedCharge);
      }
      const storedArea = window.localStorage.getItem("selectedArea");
      if (storedArea) {
        const parsed = JSON.parse(storedArea);
        if (parsed?.delivery_charge !== undefined && parsed?.delivery_charge !== null && !isNaN(Number(parsed.delivery_charge)) && Number(parsed.delivery_charge) > 0) {
          return Number(parsed.delivery_charge);
        }
      }
    } catch (e) {}
  }
  if (orderType === "delivery" || orderType === "schedule_order") {
    //convert m to km
    let convertedDistance = handleDistance(distance, origin, destination);
    let deliveryFee = convertedDistance * configData?.per_km_shipping_charge;
    let totalOrderAmount = cartItemsTotalAmount(cartList);
    const isAdminFreeDeliveryEnabled =
      configData?.admin_free_delivery?.status === true;
    const freeDeliveryType = configData?.admin_free_delivery?.type;
    const freeDeliveryThreshold =
      configData?.admin_free_delivery?.free_delivery_over;
    const isFreeDeliveryByAmount =
      freeDeliveryType === "free_delivery_by_order_amount" &&
      freeDeliveryThreshold > 0 &&
      totalOrderAmount >= freeDeliveryThreshold;
    const isFreeDeliveryToAllStores =
      freeDeliveryType === "free_delivery_to_all_store";
    //restaurant self delivery system checking
    if (Number.parseInt(storeData?.self_delivery_system) === 1) {
      const storeWiseDeliveryFee =
        convertedDistance * storeData?.per_km_shipping_charge || 0;

      if (
        storeData?.free_delivery ||
        (isAdminFreeDeliveryEnabled &&
          (isFreeDeliveryByAmount || isFreeDeliveryToAllStores))
      ) {
        return 0;
      } else {
        deliveryFee = storeWiseDeliveryFee;
        if (
          deliveryFee >= storeData?.minimum_shipping_charge &&
          deliveryFee <= storeData.maximum_shipping_charge
        ) {
          return deliveryFee;
        } else {
          if (deliveryFee < storeData?.minimum_shipping_charge) {
            return storeData?.minimum_shipping_charge;
          } else if (
            storeData?.maximum_shipping_charge !== null &&
            deliveryFee > storeData?.maximum_shipping_charge
          ) {
            return storeData?.maximum_shipping_charge;
          }
        }
      }
    } else {
      if (zoneData?.zone_data?.length > 0) {
        const chargeInfo = getInfoFromZoneData(zoneData);
        console.log({ chargeInfo });

        if (chargeInfo?.pivot?.delivery_charge_type === "fixed") {
          if (
            (isAdminFreeDeliveryEnabled &&
              (isFreeDeliveryByAmount || isFreeDeliveryToAllStores)) ||
            orderType === "take_away"
          ) {
            return 0;
          } else {
            return getDeliveryFeeByBadWeather(
              chargeInfo?.pivot?.fixed_shipping_charge + extraCharge,
              surgePrice
            );
          }
        } else {
          if (
            chargeInfo?.pivot?.per_km_shipping_charge !== null &&
            chargeInfo?.pivot?.per_km_shipping_charge >= 0
          ) {
            deliveryFee =
              convertedDistance *
              (chargeInfo?.pivot?.per_km_shipping_charge || 0);
            if (
              (isAdminFreeDeliveryEnabled &&
                (isFreeDeliveryByAmount || isFreeDeliveryToAllStores)) ||
              orderType === "take_away"
            ) {
              return 0;
            } else if (
              deliveryFee <= chargeInfo?.pivot?.minimum_shipping_charge
            ) {
              return getDeliveryFeeByBadWeather(
                chargeInfo?.pivot?.minimum_shipping_charge + extraCharge,
                surgePrice
              );
            } else if (
              deliveryFee >= chargeInfo?.pivot?.maximum_shipping_charge &&
              chargeInfo?.pivot?.maximum_shipping_charge !== null
            ) {
              return getDeliveryFeeByBadWeather(
                chargeInfo?.pivot?.maximum_shipping_charge + extraCharge,
                surgePrice
              );
            } else {
              return getDeliveryFeeByBadWeather(
                deliveryFee + extraCharge,
                surgePrice
              );
            }
          }
        }
      }
    }
  } else {
    return 0;
  }
};

export const getItemTotalWithoutDiscount = (item) => {
  return item?.price + handleVariationValuesSum(item.food_variations);
};

export const getSubTotalPrice = (cartList) => {
  if (getCurrentModuleType() === "food") {
    return cartList.reduce(
      (total, product) =>
        (product?.food_variations.length > 0
          ? getItemTotalWithoutDiscount(product)
          : product.price) *
          product.quantity +
        selectedAddonsTotal(product.selectedAddons) +
        total,
      0
    );
  } else {
    return cartList.reduce(
      (total, product) =>
        (product?.selectedOption?.length > 0
          ? product?.selectedOption?.[0]?.price
          : product.price) *
          product.quantity +
        total,
      0
    );
  }
};

const handleTaxIncludeExclude = (
  cartList,
  couponDiscount,
  storeData,
  referDiscount
) => {
  const stores = store?.getState();
  const { configData } = stores?.configData;
  if (configData && configData?.tax_included === 0) {
    return getTaxableTotalPrice(
      cartList,
      couponDiscount,
      storeData,
      referDiscount
    );
  } else {
    return 0;
  }
};

export const getCalculatedTotal = (
  cartList,
  couponDiscount,
  storeData,
  global,
  distanceData,
  couponType,
  orderType,
  freeDelivery,
  deliveryTip,
  zoneData,
  origin,
  destination,
  extraCharge,
  additionalCharge,
  packagingCharge,
  referDiscount,
  vatAmount,
  surgePrice,
  deliveryFeeOverride
) => {
  const taxAmount = Number(vatAmount || 0);
  const tipAmount = Number(deliveryTip || 0);
  const extraPackagingAmount = Number(packagingCharge || 0);
  const addCharge = Number(additionalCharge || 0);
  const refDiscount = Number(referDiscount || 0);
  const couponDisc = couponDiscount
    ? getCouponDiscount(couponDiscount, storeData, cartList)
    : 0;
  const itemsSubtotal = getSubTotalPrice(cartList);
  const prodDiscount = getProductDiscount(cartList, storeData);

  const rawDeliveryFee =
    deliveryFeeOverride !== undefined &&
    deliveryFeeOverride !== null &&
    !isNaN(Number(deliveryFeeOverride))
      ? Number(deliveryFeeOverride)
      : getDeliveryFees(
          storeData,
          global,
          cartList,
          distanceData?.data,
          couponDiscount,
          couponType,
          orderType,
          zoneData,
          origin,
          destination,
          extraCharge,
          surgePrice
        );

  const effectiveDeliveryFee =
    couponDiscount?.coupon_type === "free_delivery" ||
    freeDelivery === "true" ||
    orderType === "take_away"
      ? 0
      : Number(rawDeliveryFee || 0);

  return Math.max(
    0,
    itemsSubtotal -
      prodDiscount -
      couponDisc -
      refDiscount +
      taxAmount +
      effectiveDeliveryFee +
      tipAmount +
      addCharge +
      extraPackagingAmount
  );
};

export const isFoodAvailableBySchedule = (cart, selectedTime) => {
  if (selectedTime === "now") {
    let currentTime = dayjs();
    if (cart.length > 0) {
      let isAvailable = cart.every((item) => {
        const startTime = dayjs(item.available_time_starts, "HH:mm:ss");
        const endTime = dayjs(item.available_time_ends, "HH:mm:ss");
        return dayjs(currentTime).isBetween(startTime, endTime);
      });
      return !!isAvailable;
    }
  } else {
    if (selectedTime) {
      const slug = selectedTime.split(" ").pop();
      if (cart.length > 0) {
        const isAvailable = cart.every((item) => {
          const startTime = dayjs(item.available_time_starts, "HH:mm:ss");
          const endTime = dayjs(item.available_time_ends, "HH:mm:ss");
          const currentTime = dayjs(selectedTime, "HH:mm:ss");
          return dayjs(currentTime).isBetween(startTime, endTime);
        });
        return !!isAvailable;
      }
    }
  }
};

export const getVariation = (variations) => {
  let variation = "";
  if (variations?.length > 0) {
    variations.map((item, index) => {
      // if (index > 1) variation += `-${item.value}`
      // variation += item.value
      variation += `${index !== 0 ? "-" : ""}${item.value.type}`;
    });
  }
  return variation;
};

export const getTotalVariationsPrice = (variations) => {
  let value = 0;
  if (variations?.length > 0) {
    variations?.forEach?.((item) => {
      if (item?.values?.length > 0) {
        item?.values?.forEach((itemVal) => {
          if (itemVal?.isSelected) {
            value += Number.parseInt(itemVal?.optionPrice);
          }
        });
      }
    });
  }
  return value;
};

export const isObjectEmpty = (obj) => {
  return Object.keys(obj).length === 0 && obj.constructor === Object;
};

export const cartItemTotalDiscount = (cartList) => {
  let totalDiscount = 0;
  if (cartList?.length > 0) {
    cartList?.forEach((item) => {
      totalDiscount += getCartTotalDiscount(
        item?.totalPrice,
        item?.discount,
        item?.discount_type,
        item?.store_discount,
        item?.quantity
      );
    });
  }
  return totalDiscount;
};

export const getCartTotalDiscount = (
  price,
  discount,
  discountType,
  storeDiscount,
  quantity
) => {
  let discountTotal = 0;
  let q = quantity ? quantity : 1;
  if (Number.parseInt(storeDiscount) === 0) {
    if (discountType === "amount") {
      discountTotal = discount * q;
    } else if (discountType === "percent") {
      discountTotal = (discount / 100) * price;
    }
  } else {
    discountTotal = (storeDiscount / 100) * price;
  }
  return discountTotal;
};

// Sort products by high to low value
export const getHighToLow = (data) => {
  if (data?.length > 0) {
    return data.sort((a, b) => b.price - a.price);
  }
};
// Sort products by low to high value
const getLowToHigh = (data) => {
  if (data?.length > 0) {
    return data.sort((a, b) => a.price - b.price);
  }
};

export const removeDuplicates = (array, property) => {
  const uniqueValues = {};
  return array.filter((item) => {
    if (!uniqueValues[item[property]]) {
      uniqueValues[item[property]] = true;
      return true;
    }
    return false;
  });
};
export const getImageUrl = (storage, imageType, configData) => {
  if (!configData) return null;
  const storageMapping = {
    s3: configData.s3_base_urls,
    public: configData.base_urls,
    // Add more mappings as needed:
  };

  const baseUrlSet =
    storage === null || !storageMapping[storage?.value]
      ? configData.base_urls
      : storageMapping[storage?.value];

  const url = baseUrlSet?.[imageType];
  return url || null;
};
export const getHeaderImageUrl = (storage, imageType, landingData) => {
  if (!landingData) return null;
  const storageMapping = {
    s3: landingData.s3_base_urls,
    public: landingData.base_urls,
    // Add more mappings as needed:
  };

  const baseUrlSet =
    storage === null || !storageMapping[storage]
      ? landingData.base_urls
      : storageMapping[storage];

  const url = baseUrlSet?.[imageType];
  return url || null;
};

export const getHomePageBannerImageUrl = (storage, imageType, bannerData) => {
  if (storage === null || storage === "public") {
    return (
      bannerData.promotional_banner_url ||
      bannerData?.why_choose_url ||
      bannerData?.banner_video_content_url
    );
  } else if (storage === "s3") {
    return (
      bannerData.promotional_banner_s3_url ||
      bannerData?.why_choose_s3_url ||
      bannerData?.banner_video_content_s3_url
    );
  }
};
export const removeSpecialCharacters = (inputString) => {
  // Define the pattern for special characters
  const pattern = /[^a-zA-Z0-9\s]/g;

  // Use the replace method to remove special characters
  return inputString?.replace(pattern, "");
};
export const getDigitalMethodFromZone = (storeId, zoneData) => {
  if (!zoneData) return undefined;
  const zones =
    zoneData?.data?.zone_data ??
    zoneData?.zone_data ??
    (Array.isArray(zoneData) ? zoneData : null);

  if (Array.isArray(zones) && zones.length > 0) {
    if (storeId !== undefined && storeId !== null && storeId !== "") {
      const zone = zones.find(
        (item) => String(item?.id) === String(storeId)
      );
      if (zone) {
        return zone;
      }
    }
    return zones[0];
  }
  if (
    zoneData?.digital_payment !== undefined ||
    zoneData?.cash_on_delivery !== undefined
  ) {
    return zoneData;
  }
  if (
    zoneData?.data?.digital_payment !== undefined ||
    zoneData?.data?.cash_on_delivery !== undefined
  ) {
    return zoneData.data;
  }
  return undefined;
};
export function capitalizeText(text) {
  return text
    .split(" ") // Split the string into an array of words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // Capitalize the first letter and make the rest lowercase
    .join(" "); // Join the words back into a string
}
export function formatPhoneNumber(number) {
  const str = number?.toString();
  // Empty input must clear the field — without this guard, clearing the
  // phone input leaves a lone "+" behind.
  if (!str) return "";
  if (str.startsWith("+")) return str;
  return `+${str}`;
}

function isEmail(input) {
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailPattern.test(input);
}
function isPhoneNumber(input) {
  const phonePattern =
    /^\+?[0-9]{1,4}?[-.s]?(\(?\d{1,3}?\))?[-.s]?\d{1,4}[-.s]?\d{1,4}[-.s]?\d{1,9}$/;
  return phonePattern.test(input);
}
export function checkInput(input) {
  if (isEmail(input)) {
    return "email";
  } else if (isPhoneNumber(input)) {
    return "phone";
  } else {
    return "invalid";
  }
}
export function maskSensitiveInfo(input) {
  if (input) {
    if (input?.includes("@")) {
      const [localPart, domain] = input.split("@");
      const maskedLocalPart =
        localPart.slice(0, 2) + "*".repeat(localPart.length - 2);

      return `${maskedLocalPart}@${domain}`;
    } else {
      const maskedSection = input.slice(4, -3).replace(/\d/g, "*");
      return input.slice(0, 4) + maskedSection + input.slice(-3);
    }
  }
}
// utils/debounce.js
export function debounce(func, delay = 500) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      func(...args);
    }, delay);
  };
}
export const handleFailedOrderPlace = ({
  paymentMethod,
  paymentFailedData,
  handlePayment,
  paymentMethodUpdateMutation,
  walletPaymentMutation,
  profileInfo,
  orderId,
  baseUrl,
  router,
}) => {
  if (paymentMethod === "cash_on_delivery") {
    if (
      paymentFailedData?.maximum_cod_order_amount >
      paymentFailedData?.order_amount
    ) {
      handlePayment(paymentMethodUpdateMutation);
    } else {
      toast.error(cod_exceeds_message);
    }
  } else if (paymentMethod === "wallet") {
    handlePayment(walletPaymentMutation);
  } else if (paymentMethod === "offline_payment") {
    router.push(
      {
        pathname: "/checkout",
        query: {
          page: "cart",
          method: "offline",
          incomplete_payment: true,
          order_id: orderId,
        },
      },
      undefined,
      { shallow: true }
    );
  } else {
    const payment_platform = "web";
    const page = "my-orders";
    const callBackUrl = `${window.location.origin}/profile?page=${page}`;
    const paymentBaseUrl =
      process.env.NEXT_PUBLIC_BASE_URL || "https://admin.domains4gulf.com";
    const url = `${paymentBaseUrl}/payment-mobile?order_id=${orderId}&customer_id=${profileInfo?.id}&payment_platform=${payment_platform}&callback=${callBackUrl}&payment_method=${paymentMethod}`;

    window.location.href = url;
  }
};

/**
 * Checks if ANY item in the active cart or item list is takeaway-only.
 *
 * @param {Array} cartList - The list of cart items or products
 * @returns {boolean} - true if any item requires takeaway / in-store pickup
 */
export const isCartTakeawayOnly = (cartList = []) => {
  if (!Array.isArray(cartList) || cartList.length === 0) {
    return false;
  }

  return cartList.some((cartItem) => {
    if (!cartItem) return false;
    const item = cartItem.item || cartItem;
    return (
      item?.is_takeaway_only === 1 ||
      item?.is_takeaway_only === "1" ||
      item?.is_takeaway_only === true ||
      cartItem?.is_takeaway_only === 1 ||
      cartItem?.is_takeaway_only === "1" ||
      cartItem?.is_takeaway_only === true
    );
  });
};

